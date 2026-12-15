import { USDC_MINT, WRAPPED_SOL_MINT } from '../solana/solana.constant';

/** Tokens that skip the safety checks. */
export const TRUSTED_MINTS = new Set([USDC_MINT, WRAPPED_SOL_MINT]);

export const SAFETY_RULES = {
  /** Block below this much USD in the token's top pools. */
  minLiquidityUsd: 10_000,
  /** Warn when the 10 largest holders own more than this percent. */
  maxTop10HoldersPct: 50,
  /** Warn below this GeckoTerminal score (0 to 100). */
  minGtScore: 30,
};
