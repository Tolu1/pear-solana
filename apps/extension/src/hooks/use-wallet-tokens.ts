import { useQuery } from "@tanstack/react-query";
import { getWalletTokens } from "@/core/wallet/get-wallet-tokens";
import {
  findWalletToken,
  selectPayToken,
} from "@/core/wallet/select-pay-token";
import { walletTokenKeys } from "@/lib/query-keys";
import { useWalletStore } from "@/stores/wallet.store";
import { usePayTokenStore } from "@/stores/pay-token.store";

/** The wallet's tokens, the one Pear pays with, and any awaiting confirmation. */
export function useWalletTokens() {
  const address = useWalletStore((state) => state.address);
  const chosenMint = usePayTokenStore((state) => state.chosenMint);
  const pendingMint = usePayTokenStore((state) => state.pendingMint);
  const query = useQuery({
    queryKey: walletTokenKeys.of(address),
    queryFn: () => getWalletTokens(address),
    staleTime: 30_000,
  });
  const tokens = query.data ?? [];

  return {
    ...query,
    tokens,
    payToken: selectPayToken(tokens, chosenMint),
    pendingToken: findWalletToken(tokens, pendingMint),
  };
}
