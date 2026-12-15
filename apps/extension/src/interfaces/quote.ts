export interface Quote {
  id: string;
  amount: string;
  currencyCode: string;
  cardFee: string;
  cryptoAmount: string;
  /** Checkout currency per token. */
  rate: string;
  tokenId: string;
  /** Swap price impact as a fraction (0.02 is 2%); null when no swap. */
  priceImpact: number | null;
  expiresAt: Date;
  createdAt: Date;
}
