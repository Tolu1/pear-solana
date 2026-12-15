import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  type JupiterErrorApiResponse,
  type JupiterQuoteApiResponse,
} from './interfaces/jupiter-quote-api-response.interface';
import { type SwapQuote } from './interfaces/swap-quote.interface';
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
    const baseUrl =
      this.configService.get<string>('JUPITER_API_URL') || DEFAULT_API_URL;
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

    const quote = (await response.json()) as JupiterQuoteApiResponse;
    return {
      inputMint: quote.inputMint,
      inAmount: BigInt(quote.inAmount),
      maxInAmount: BigInt(quote.otherAmountThreshold),
      outAmount: BigInt(quote.outAmount),
      priceImpact: Number(quote.priceImpactPct),
    };
  }
}
