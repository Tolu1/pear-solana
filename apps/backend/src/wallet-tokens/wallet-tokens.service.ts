import { Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import { SolanaRpcService } from '../solana/solana-rpc.service';
import { CoinGeckoService } from '../rates/coingecko.service';
import {
  SOL_FEE_RESERVE_LAMPORTS,
  WRAPPED_SOL_MINT,
} from '../solana/solana.constant';
import { type TokenHolding } from '../solana/interfaces/token-holding.interface';
import { TokenSafetyService } from './token-safety.service';
import { type WalletToken } from './interfaces/wallet-token.interface';

@Injectable()
export class WalletTokensService {
  constructor(
    private readonly solanaRpc: SolanaRpcService,
    private readonly coinGecko: CoinGeckoService,
    private readonly tokenSafety: TokenSafetyService,
  ) {}

  /** The wallet's tokens, usable ones first, each sorted by USD value. */
  async findAll(owner: string): Promise<WalletToken[]> {
    // NFTs have no decimals; Pear can't pay with them.
    const holdings = (await this.solanaRpc.getHoldings(owner)).filter(
      (holding) => holding.decimals > 0,
    );
    const market = await this.coinGecko.getSolanaTokens(
      holdings.map((holding) => holding.mint),
    );

    const tokens = await Promise.all(
      holdings.map(async (holding): Promise<WalletToken> => {
        const token = market.get(holding.mint);
        const amount = toAmount(holding.rawAmount, holding.decimals);
        const safety = await this.tokenSafety.check(holding.mint, token);
        return {
          mint: holding.mint,
          symbol: token?.symbol ?? shortMint(holding.mint),
          name:
            holding.mint === WRAPPED_SOL_MINT
              ? 'Solana'
              : (token?.name ?? 'Unknown token'),
          imageUrl: token?.imageUrl ?? null,
          decimals: holding.decimals,
          amount,
          spendableAmount: toAmount(spendable(holding), holding.decimals),
          priceUsd: token?.priceUsd ?? null,
          valueUsd:
            token?.priceUsd != null
              ? new Decimal(amount).times(token.priceUsd).toNumber()
              : null,
          safety,
        };
      }),
    );

    return tokens.sort(
      (a, b) =>
        Number(a.safety.verdict === 'blocked') -
          Number(b.safety.verdict === 'blocked') ||
        (b.valueUsd ?? 0) - (a.valueUsd ?? 0),
    );
  }
}

function spendable(holding: TokenHolding): bigint {
  if (holding.mint !== WRAPPED_SOL_MINT) return holding.rawAmount;
  const rest = holding.rawAmount - SOL_FEE_RESERVE_LAMPORTS;
  return rest > 0n ? rest : 0n;
}

function toAmount(rawAmount: bigint, decimals: number): string {
  return new Decimal(rawAmount.toString())
    .dividedBy(new Decimal(10).pow(decimals))
    .toFixed();
}

function shortMint(mint: string): string {
  return `${mint.slice(0, 4)}…${mint.slice(-4)}`;
}
