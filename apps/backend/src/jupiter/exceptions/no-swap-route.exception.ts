import { UnprocessableEntityException } from '@nestjs/common';

export class NoSwapRouteException extends UnprocessableEntityException {
  constructor(mint: string) {
    super(`No swap route from ${mint} to USDC`);
  }
}
