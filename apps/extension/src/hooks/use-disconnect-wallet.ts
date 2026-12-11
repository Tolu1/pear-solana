import { useMutation } from "@tanstack/react-query";
import { disconnectWallet } from "@/core/wallet/disconnect-wallet";

export function useDisconnectWallet() {
  return useMutation({ mutationFn: disconnectWallet, throwOnError: true });
}
