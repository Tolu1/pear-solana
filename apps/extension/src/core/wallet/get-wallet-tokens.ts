import { getWalletTokens as fetchWalletTokens } from "@/lib/api/wallets/get-wallet-tokens";
import type { WalletToken } from "@/interfaces/wallet-token";

export async function getWalletTokens(
  address: string | null,
): Promise<WalletToken[]> {
  if (!address) return [];
  return fetchWalletTokens(address);
}
