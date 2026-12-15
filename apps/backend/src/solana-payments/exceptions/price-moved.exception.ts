import { ConflictException } from '@nestjs/common';

export class PriceMovedException extends ConflictException {
  constructor() {
    super('The token price moved since the quote. Refresh to get a new one.');
  }
}
