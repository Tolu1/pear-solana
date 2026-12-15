import { create } from "zustand";
import { persist } from "zustand/middleware";

interface PayTokenStore {
  /** The token the person last chose; null until they choose one. */
  chosenMint: string | null;
  /** A risky token waiting for the person to confirm it. */
  pendingMint: string | null;
  setChosenMint: (mint: string | null) => void;
  setPendingMint: (mint: string | null) => void;
}

export const usePayTokenStore = create<PayTokenStore>()(
  persist(
    (set) => ({
      chosenMint: null,
      pendingMint: null,
      setChosenMint: (chosenMint) => set({ chosenMint, pendingMint: null }),
      setPendingMint: (pendingMint) => set({ pendingMint }),
    }),
    {
      name: "pear:pay-token",
      partialize: (state) => ({ chosenMint: state.chosenMint }),
    },
  ),
);
