import { type CurrencyCode } from '../../common/constants/supported-currencies.contant';
import { Quote } from '../interfaces/quote.interface';

export class QuoteResponseDto implements Quote {
  id: string;
  amount: string;
  currencyCode: CurrencyCode;
  cardFee: string;
  cryptoAmount: string;
  rate: string;
  tokenId: string;
  /** Swap price impact as a fraction (0.02 is 2%); null when no swap is needed. */
  priceImpact: string | null;
  /** USDC Pear must receive on Solana; null for EVM quotes. */
  settlementAmount: string | null;
  expiresAt: Date;
  consumedAt: Date | null;
  createdAt: Date;
}
