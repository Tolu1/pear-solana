import { create } from "zustand";
import type { Quote } from "@/interfaces/quote";

/** What the quote means for the token Pear pays with. */
export interface PayWith {
  symbol: string;
  /** CoinGecko's market price in USD; null if it has none. */
  priceUsd: number | null;
  /** False when the wallet holds less than the quote asks for. */
  enough: boolean;
  /** True when swapping loses more than Pear's limit to price impact. */
  highPriceImpact: boolean;
}

interface QuoteStore {
  quote: Quote | null;
  payWith: PayWith | null;
  setQuote: (quote: Quote | null, payWith?: PayWith | null) => void;
  reset: () => void;
}

export const useQuoteStore = create<QuoteStore>((set) => ({
  quote: null,
  payWith: null,
  setQuote: (quote, payWith = null) => set({ quote, payWith }),
  reset: () => set(useQuoteStore.getInitialState()),
}));
