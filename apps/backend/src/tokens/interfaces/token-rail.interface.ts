export interface TokenRail {
  id: string;
  tokenId: string;
  chainId: number;
  network: string;
  /** An EVM address, or a Solana mint for network 'solana'. */
  tokenAddress: string;
  /** Where Pear receives payment: an EVM address or a Solana wallet. */
  paymentAddress: string;
  confirmations: number;
}
