import { Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import {
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import {
  PublicKey,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js';
import { JupiterService } from '../jupiter/jupiter.service';
import { CoinGeckoService } from '../rates/coingecko.service';
import { SolanaRpcService } from '../solana/solana-rpc.service';
import {
  PEAR_SOLANA_WALLET,
  USDC_DECIMALS,
  USDC_MINT,
} from '../solana/solana.constant';
import { TransferFailedException } from '../blockchain/exceptions/transfer-failed.exception';
import { TransferMismatchException } from '../blockchain/exceptions/transfer-mismatch.exception';
import { PriceMovedException } from './exceptions/price-moved.exception';

/** How much more of the token a payment may take than its quote said. */
const MAX_PRICE_MOVE = 0.02;
const CONFIRM_TIMEOUT_MS = 60_000;
const CONFIRM_POLL_MS = 2_000;

interface PaymentRequest {
  payer: string;
  /** The token the payer pays with. */
  tokenMint: string;
  /** The token amount the quote showed, as a decimal string. */
  quotedTokenAmount: string;
  /** USDC Pear must receive, as a decimal string. */
  usdcAmount: string;
}

/**
 * Pays Pear on Solana in one transaction: the payer's token is swapped and
 * exactly the USDC owed lands in Pear's wallet. Pear never holds the
 * payer's token.
 */
@Injectable()
export class SolanaPaymentsService {
  constructor(
    private readonly jupiter: JupiterService,
    private readonly solanaRpc: SolanaRpcService,
    private readonly coinGecko: CoinGeckoService,
  ) {}

  /** An unsigned transaction, as base64, for the payer's wallet to sign. */
  async buildTransaction(request: PaymentRequest): Promise<string> {
    const usdcRaw = toRaw(request.usdcAmount, USDC_DECIMALS);
    const pearUsdcAccount = usdcAccountOf(PEAR_SOLANA_WALLET);

    if (request.tokenMint === USDC_MINT) {
      return this.buildUsdcTransfer(request.payer, pearUsdcAccount, usdcRaw);
    }

    const { quote, transaction } = await this.jupiter.buildExactOutSwap({
      inputMint: request.tokenMint,
      outputMint: USDC_MINT,
      outAmount: usdcRaw,
      user: request.payer,
      destinationTokenAccount: pearUsdcAccount.toBase58(),
    });

    const token = (
      await this.coinGecko.getSolanaTokens([request.tokenMint])
    ).get(request.tokenMint);
    if (!token) throw new PriceMovedException();
    const quoted = toRaw(request.quotedTokenAmount, token.decimals);
    const limit = BigInt(
      new Decimal(quoted.toString())
        .times(1 + MAX_PRICE_MOVE)
        .toDecimalPlaces(0, Decimal.ROUND_DOWN)
        .toFixed(),
    );
    if (quote.inAmount > limit) throw new PriceMovedException();

    return transaction;
  }

  /**
   * Waits for the transaction to confirm, then checks the payer sent it and
   * Pear's wallet received at least the USDC owed.
   */
  async assertPayment(
    signature: string,
    payer: string,
    usdcAmount: string,
  ): Promise<void> {
    const deadline = Date.now() + CONFIRM_TIMEOUT_MS;
    let tx = await this.solanaRpc.getConfirmedTransaction(signature);
    while (!tx && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, CONFIRM_POLL_MS));
      tx = await this.solanaRpc.getConfirmedTransaction(signature);
    }

    if (!tx || !tx.succeeded) throw new TransferFailedException();
    if (tx.feePayer !== payer) throw new TransferMismatchException();

    const received = tx.tokenBalanceChange(PEAR_SOLANA_WALLET, USDC_MINT);
    if (received < toRaw(usdcAmount, USDC_DECIMALS)) {
      throw new TransferMismatchException();
    }
  }

  private async buildUsdcTransfer(
    payer: string,
    pearUsdcAccount: PublicKey,
    usdcRaw: bigint,
  ): Promise<string> {
    const payerKey = new PublicKey(payer);
    const message = new TransactionMessage({
      payerKey,
      recentBlockhash: await this.solanaRpc.getLatestBlockhash(),
      instructions: [
        createTransferCheckedInstruction(
          usdcAccountOf(payer),
          new PublicKey(USDC_MINT),
          pearUsdcAccount,
          payerKey,
          usdcRaw,
          USDC_DECIMALS,
        ),
      ],
    }).compileToV0Message();
    const transaction = new VersionedTransaction(message);
    return Buffer.from(transaction.serialize()).toString('base64');
  }
}

function usdcAccountOf(owner: string): PublicKey {
  return getAssociatedTokenAddressSync(
    new PublicKey(USDC_MINT),
    new PublicKey(owner),
    true,
  );
}

function toRaw(amount: string, decimals: number): bigint {
  return BigInt(
    new Decimal(amount)
      .times(new Decimal(10).pow(decimals))
      .toDecimalPlaces(0, Decimal.ROUND_UP)
      .toFixed(),
  );
}
