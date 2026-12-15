export interface PaymentIntent {
  id: string;
  quoteId: string;
  railId: string;
  status: PaymentIntentStatus;
  amount: string;
  currencyCode: string;
  /** What the payer pays, in whole tokens. */
  cryptoAmount: string;
  tokenId: string;
  fromAddress: string;
  merchantDomain: string;
  metadata: Record<string, unknown> | null;
  expiresAt: Date;
  createdAt: Date;
}

export type PaymentIntentStatus =
  | "requires_transfer"
  | "processing"
  | "succeeded"
  | "canceled"
  | "expired";
