import { BadRequestException } from '@nestjs/common';

export class PaymentIntentMismatchException extends BadRequestException {
  constructor() {
    super("The quote, rail and wallet don't belong to the same network");
  }
}
