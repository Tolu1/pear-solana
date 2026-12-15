import { type TokenInfo } from '../../rates/interfaces/token-info.interface';

/**
 * trusted: USDC and SOL, not checked.
 * passed: checked, nothing found.
 * warning: usable after the person confirms.
 * blocked: Pear won't take it.
 */
export const SAFETY_VERDICTS = [
  'trusted',
  'passed',
  'warning',
  'blocked',
] as const;
export type SafetyVerdict = (typeof SAFETY_VERDICTS)[number];

export const SAFETY_REASONS = [
  'no_market_data',
  'honeypot',
  'freeze_authority',
  'low_liquidity',
  'top_holders',
  'mint_authority',
  'low_score',
] as const;
export type SafetyReason = (typeof SAFETY_REASONS)[number];

export interface TokenSafety {
  verdict: SafetyVerdict;
  reasons: SafetyReason[];
  facts: (TokenInfo & { liquidityUsd: number | null }) | null;
}
