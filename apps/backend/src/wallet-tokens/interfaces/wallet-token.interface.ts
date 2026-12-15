import { type TokenSafety } from './token-safety.interface';

export interface WalletToken {
  mint: string;
  symbol: string;
  name: string;
  imageUrl: string | null;
  decimals: number;
  /** Whole-token amount as a decimal string. */
  amount: string;
  /** What Pear can spend; for SOL this keeps some back for network fees. */
  spendableAmount: string;
  priceUsd: number | null;
  valueUsd: number | null;
  safety: TokenSafety;
}
