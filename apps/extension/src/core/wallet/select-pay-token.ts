import type { WalletToken } from "@/interfaces/wallet-token";

export const SOL_MINT = "So11111111111111111111111111111111111111112";

/**
 * The token Pear pays with: the one the person chose last, if they still
 * hold it and Pear still takes it; otherwise SOL, which every Solana wallet
 * holds for network fees. Null when the wallet has nothing Pear can use.
 */
export function selectPayToken(
  tokens: WalletToken[],
  chosenMint: string | null,
): WalletToken | null {
  const usable = tokens.filter((token) => token.verdict !== "blocked");
  return (
    usable.find((token) => token.mint === chosenMint) ??
    usable.find((token) => token.mint === SOL_MINT) ??
    usable[0] ??
    null
  );
}

/** The token in the list with this mint, if the wallet holds it. */
export function findWalletToken(
  tokens: WalletToken[],
  mint: string | null,
): WalletToken | null {
  return tokens.find((token) => token.mint === mint) ?? null;
}
