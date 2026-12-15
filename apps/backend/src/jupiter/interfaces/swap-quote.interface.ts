export interface SwapQuote {
  inputMint: string;
  /** Expected input, in the input token's smallest unit. */
  inAmount: bigint;
  /** Most the swap may take after slippage, in the smallest unit. */
  maxInAmount: bigint;
  /** Exact output, in the output token's smallest unit. */
  outAmount: bigint;
  /** A fraction: 0.02 is 2%. */
  priceImpact: number;
}
