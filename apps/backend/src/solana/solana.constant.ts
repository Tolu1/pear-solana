export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
export const WRAPPED_SOL_MINT = 'So11111111111111111111111111111111111111112';

export const TOKEN_PROGRAM_IDS = [
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
];

export const SOL_DECIMALS = 9;
export const USDC_DECIMALS = 6;

/** Pear's Solana wallet, where every payment lands as USDC. */
export const PEAR_SOLANA_WALLET = '2mHe6s4mjvJXrBKDbWwwchYWG7WNpwZwCbJ2vcbwR2MV';

/** SOL left in the wallet for network fees and rent. */
export const SOL_FEE_RESERVE_LAMPORTS = 10_000_000n;

const BASE58_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function isSolanaAddress(value: unknown): value is string {
  return typeof value === 'string' && BASE58_ADDRESS.test(value);
}
