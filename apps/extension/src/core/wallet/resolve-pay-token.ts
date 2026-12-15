import { queryClient } from "@/lib/query-client";
import { walletTokenKeys } from "@/lib/query-keys";
import { useWalletStore } from "@/stores/wallet.store";
import { usePayTokenStore } from "@/stores/pay-token.store";
import type { WalletToken } from "@/interfaces/wallet-token";
import { getWalletTokens } from "./get-wallet-tokens";
import { selectPayToken } from "./select-pay-token";

/** The token Pear pays with right now, from the cached wallet tokens. */
export async function resolvePayToken(): Promise<WalletToken | null> {
  const { address } = useWalletStore.getState();
  const tokens = await queryClient.fetchQuery({
    queryKey: walletTokenKeys.of(address),
    queryFn: () => getWalletTokens(address),
  });
  return selectPayToken(tokens, usePayTokenStore.getState().chosenMint);
}
