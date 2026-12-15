export type SafetyVerdict = "trusted" | "passed" | "warning" | "blocked";

export type SafetyReason =
  | "no_market_data"
  | "honeypot"
  | "freeze_authority"
  | "low_liquidity"
  | "top_holders"
  | "mint_authority"
  | "low_score";

/** What CoinGecko knows about a token. `null` means it doesn't know. */
export interface TokenFacts {
  gtScore: number | null;
  verified: boolean;
  mintAuthority: boolean | null;
  freezeAuthority: boolean | null;
  isHoneypot: boolean | null;
  top10HoldersPct: number | null;
  liquidityUsd: number | null;
}

export interface WalletToken {
  mint: string;
  symbol: string;
  name: string;
  imageUrl: string | null;
  amount: string;
  spendableAmount: string;
  /** CoinGecko's market price. */
  priceUsd: number | null;
  valueUsd: number | null;
  verdict: SafetyVerdict;
  reasons: SafetyReason[];
  facts: TokenFacts | null;
}
