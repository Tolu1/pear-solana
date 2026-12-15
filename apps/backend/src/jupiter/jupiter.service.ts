import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  type JupiterErrorApiResponse,
  type JupiterQuoteApiResponse,
} from './interfaces/jupiter-quote-api-response.interface';
import { type SwapQuote } from './interfaces/swap-quote.interface';
import { type JupiterSwapApiResponse } from './interfaces/jupiter-swap-api-response.interface';
import { NoSwapRouteException } from './exceptions/no-swap-route.exception';

const DEFAULT_API_URL = 'https://lite-api.jup.ag';
const SLIPPAGE_BPS = 50;
const NO_ROUTE_ERROR_CODES = ['COULD_NOT_FIND_ANY_ROUTE', 'TOKEN_NOT_TRADABLE'];

/** Executes swaps. It never decides whether a token is safe or what it is worth. */
@Injectable()
export class JupiterService {
  constructor(private readonly configService: ConfigService) {}

  /** Quote a swap that ends with exactly `outAmount` of `outputMint`. */
  async quoteExactOut(
    inputMint: string,
    outputMint: string,
    outAmount: bigint,
  ): Promise<SwapQuote> {
    const quote = await this.fetchExactOutQuote(
      inputMint,
      outputMint,
      outAmount,
    );
    return toSwapQuote(quote);
  }

  /**
   * An unsigned transaction, for `user` to sign, that swaps their token and
   * delivers exactly `outAmount` of `outputMint` into `destinationTokenAccount`.
   * The output never passes through the user's wallet or Pear's hands as
   * anything but the final token.
   */
  async buildExactOutSwap(params: {
    inputMint: string;
    outputMint: string;
    outAmount: bigint;
    user: string;
    destinationTokenAccount: string;
  }): Promise<{ quote: SwapQuote; transaction: string }> {
    const quote = await this.fetchExactOutQuote(
      params.inputMint,
      params.outputMint,
      params.outAmount,
    );
    const response = await fetch(`${this.baseUrl()}/swap/v1/swap`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        quoteResponse: quote,
        userPublicKey: params.user,
        destinationTokenAccount: params.destinationTokenAccount,
        wrapAndUnwrapSol: true,
        dynamicComputeUnitLimit: true,
        prioritizationFeeLamports: 'auto',
      }),
    });
    if (!response.ok) {
      throw new Error(`Jupiter swap returned ${response.status}`);
    }
    const swap = (await response.json()) as JupiterSwapApiResponse;
    return { quote: toSwapQuote(quote), transaction: swap.swapTransaction };
  }

  private baseUrl(): string {
    return this.configService.get<string>('JUPITER_API_URL') || DEFAULT_API_URL;
  }

  private async fetchExactOutQuote(
    inputMint: string,
    outputMint: string,
    outAmount: bigint,
  ): Promise<JupiterQuoteApiResponse> {
    const baseUrl = this.baseUrl();
    const params = new URLSearchParams({
      inputMint,
      outputMint,
      amount: outAmount.toString(),
      swapMode: 'ExactOut',
      slippageBps: SLIPPAGE_BPS.toString(),
    });
    const response = await fetch(`${baseUrl}/swap/v1/quote?${params}`);

    if (!response.ok) {
      const error = (await response
        .json()
        .catch(() => ({}))) as JupiterErrorApiResponse;
      if (error.errorCode && NO_ROUTE_ERROR_CODES.includes(error.errorCode)) {
        throw new NoSwapRouteException(inputMint);
      }
      throw new Error(
        `Jupiter quote returned ${response.status}: ${error.error ?? response.statusText}`,
      );
    }

    return (await response.json()) as JupiterQuoteApiResponse;
  }
}

function toSwapQuote(quote: JupiterQuoteApiResponse): SwapQuote {
  return {
    inputMint: quote.inputMint,
    inAmount: BigInt(quote.inAmount),
    maxInAmount: BigInt(quote.otherAmountThreshold),
    outAmount: BigInt(quote.outAmount),
    priceImpact: Number(quote.priceImpactPct),
  };
}
