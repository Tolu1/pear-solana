export interface ConfirmedTransaction {
  succeeded: boolean;
  /** The wallet that paid the fee and signed. */
  feePayer: string;
  /** Change in a wallet's balance of a token, in its smallest unit. */
  tokenBalanceChange: (owner: string, mint: string) => bigint;
}
