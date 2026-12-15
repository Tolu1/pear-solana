import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class SubmitPaymentIntentDto {
  @IsNotEmpty()
  @IsString()
  // An EVM transaction hash, or a base58 Solana transaction signature.
  @Matches(/^(0x[0-9a-fA-F]{64}|[1-9A-HJ-NP-Za-km-z]{64,88})$/, {
    message:
      'txHash must be a 0x-prefixed 32-byte hex hash or a Solana signature',
  })
  txHash: string;
}
