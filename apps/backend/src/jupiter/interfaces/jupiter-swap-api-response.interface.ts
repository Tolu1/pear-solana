export interface JupiterSwapApiResponse {
  /** Base64 of an unsigned versioned transaction. */
  swapTransaction: string;
  simulationError: { error: string } | null;
}
