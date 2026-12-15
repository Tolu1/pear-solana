export interface OnchainToken {
  mint: string;
  name: string;
  symbol: string;
  decimals: number;
  imageUrl: string | null;
  priceUsd: number | null;
  /** Total USD held in the token's top pools. */
  liquidityUsd: number | null;
}
