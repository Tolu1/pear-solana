import { ApiProperty } from '@nestjs/swagger';
import {
  SAFETY_REASONS,
  SAFETY_VERDICTS,
  type SafetyReason,
  type SafetyVerdict,
  type TokenSafety,
} from '../interfaces/token-safety.interface';
import { type WalletToken } from '../interfaces/wallet-token.interface';

export class TokenFactsDto {
  gtScore: number | null;
  verified: boolean;
  mintAuthority: boolean | null;
  freezeAuthority: boolean | null;
  isHoneypot: boolean | null;
  top10HoldersPct: number | null;
  liquidityUsd: number | null;
}

export class TokenSafetyDto implements TokenSafety {
  @ApiProperty({
    type: 'string',
    enum: SAFETY_VERDICTS,
    enumName: 'SafetyVerdict',
  })
  verdict: SafetyVerdict;

  @ApiProperty({
    type: 'string',
    enum: SAFETY_REASONS,
    enumName: 'SafetyReason',
    isArray: true,
  })
  reasons: SafetyReason[];

  facts: TokenFactsDto | null;
}

export class WalletTokenResponseDto implements WalletToken {
  mint: string;
  symbol: string;
  name: string;
  imageUrl: string | null;
  decimals: number;
  amount: string;
  spendableAmount: string;
  priceUsd: number | null;
  valueUsd: number | null;
  safety: TokenSafetyDto;
}
