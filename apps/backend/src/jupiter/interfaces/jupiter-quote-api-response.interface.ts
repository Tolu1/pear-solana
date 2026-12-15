export interface JupiterQuoteApiResponse {
  inputMint: string;
  inAmount: string;
  outputMint: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: 'ExactIn' | 'ExactOut';
  /** A fraction: "0.02" is 2%. */
  priceImpactPct: string;
}

export interface JupiterErrorApiResponse {
  error?: string;
  errorCode?: string;
}
