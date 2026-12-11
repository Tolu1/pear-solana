import { useWalletStore } from "@/stores/wallet.store";

export async function disconnectWallet(): Promise<void> {
  useWalletStore.getState().disconnect();
}
