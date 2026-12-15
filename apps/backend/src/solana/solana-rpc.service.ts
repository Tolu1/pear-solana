import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  type SolanaGetBalanceApiResponse,
  type SolanaLatestBlockhashApiResponse,
  type SolanaTransactionApiResponse,
  type SolanaRpcApiResponse,
  type SolanaTokenAccountsApiResponse,
} from './interfaces/solana-rpc-api-response.interface';
import { type TokenHolding } from './interfaces/token-holding.interface';
import { type ConfirmedTransaction } from './interfaces/confirmed-transaction.interface';
import {
  SOL_DECIMALS,
  TOKEN_PROGRAM_IDS,
  WRAPPED_SOL_MINT,
} from './solana.constant';

const DEFAULT_RPC_URL = 'https://api.mainnet-beta.solana.com';

@Injectable()
export class SolanaRpcService {
  constructor(private readonly configService: ConfigService) {}

  /**
   * Every token the wallet holds, SOL included (as the wrapped SOL mint,
   * merged with any wrapped SOL account), with empty accounts left out.
   */
  async getHoldings(owner: string): Promise<TokenHolding[]> {
    const [balance, ...accountLists] = await Promise.all([
      this.call<SolanaGetBalanceApiResponse>('getBalance', [owner]),
      ...TOKEN_PROGRAM_IDS.map((programId) =>
        this.call<SolanaTokenAccountsApiResponse>('getTokenAccountsByOwner', [
          owner,
          { programId },
          { encoding: 'jsonParsed' },
        ]),
      ),
    ]);

    const holdings = new Map<string, TokenHolding>();
    holdings.set(WRAPPED_SOL_MINT, {
      mint: WRAPPED_SOL_MINT,
      rawAmount: BigInt(balance.value),
      decimals: SOL_DECIMALS,
    });

    for (const { account } of accountLists.flatMap((list) => list.value)) {
      const { mint, tokenAmount } = account.data.parsed.info;
      const rawAmount = BigInt(tokenAmount.amount);
      const existing = holdings.get(mint);
      holdings.set(mint, {
        mint,
        rawAmount: (existing?.rawAmount ?? 0n) + rawAmount,
        decimals: tokenAmount.decimals,
      });
    }

    return [...holdings.values()].filter((holding) => holding.rawAmount > 0n);
  }

  async getLatestBlockhash(): Promise<string> {
    const { value } = await this.call<SolanaLatestBlockhashApiResponse>(
      'getLatestBlockhash',
      [{ commitment: 'confirmed' }],
    );
    return value.blockhash;
  }

  /** A confirmed transaction, or null if it hasn't confirmed (yet). */
  async getConfirmedTransaction(
    signature: string,
  ): Promise<ConfirmedTransaction | null> {
    const tx = await this.call<SolanaTransactionApiResponse>('getTransaction', [
      signature,
      {
        commitment: 'confirmed',
        encoding: 'jsonParsed',
        maxSupportedTransactionVersion: 0,
      },
    ]);
    if (!tx?.meta) return null;

    const { meta } = tx;
    const balance = (
      list: typeof meta.preTokenBalances,
      owner: string,
      mint: string,
    ) =>
      (list ?? [])
        .filter((entry) => entry.owner === owner && entry.mint === mint)
        .reduce((sum, entry) => sum + BigInt(entry.uiTokenAmount.amount), 0n);

    return {
      succeeded: meta.err === null,
      feePayer: tx.transaction.message.accountKeys[0]?.pubkey ?? '',
      tokenBalanceChange: (owner, mint) =>
        balance(meta.postTokenBalances, owner, mint) -
        balance(meta.preTokenBalances, owner, mint),
    };
  }

  private async call<T>(method: string, params: unknown[]): Promise<T> {
    const url =
      this.configService.get<string>('SOLANA_RPC_URL') || DEFAULT_RPC_URL;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    });

    if (!response.ok) {
      throw new Error(`Solana RPC ${method} returned ${response.status}`);
    }

    const data = (await response.json()) as SolanaRpcApiResponse<T>;
    if (data.error || data.result === undefined) {
      throw new Error(
        `Solana RPC ${method} failed: ${data.error?.message ?? 'no result'}`,
      );
    }
    return data.result;
  }
}
