import { create } from "zustand";
import { persist } from "zustand/middleware";

interface WalletStore {
  address: string | null;
  walletName: string | null;
  signingUp: boolean;
  setConnected: (address: string, walletName: string) => void;
  setSigningUp: (signingUp: boolean) => void;
  disconnect: () => void;
}

export const useWalletStore = create<WalletStore>()(
  persist(
    (set) => ({
      address: null,
      walletName: null,
      signingUp: false,
      setConnected: (address, walletName) =>
        set({ address, walletName, signingUp: false }),
      setSigningUp: (signingUp) => set({ signingUp }),
      disconnect: () =>
        set({ address: null, walletName: null, signingUp: false }),
    }),
    {
      name: "pear:solana-wallet",
      partialize: (state) => ({
        address: state.address,
        walletName: state.walletName,
      }),
    },
  ),
);
