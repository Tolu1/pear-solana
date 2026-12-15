export interface TokenHolding {
  mint: string;
  /** Amount in the token's smallest unit. */
  rawAmount: bigint;
  decimals: number;
}
