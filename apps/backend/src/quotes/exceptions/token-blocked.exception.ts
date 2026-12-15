import { UnprocessableEntityException } from '@nestjs/common';
import { type SafetyReason } from '../../wallet-tokens/interfaces/token-safety.interface';

export class TokenBlockedException extends UnprocessableEntityException {
  constructor(reasons: SafetyReason[]) {
    super(`Pear can't take this token: ${reasons.join(', ')}`);
  }
}
