import { PaymentIntentStatus } from '../enums/payment-intent-status.enum';
import { Quote } from '../../quotes/interfaces/quote.interface';
import { TokenRail } from '../../tokens/interfaces/token-rail.interface';

export interface PaymentIntent {
  id: string;
  status: PaymentIntentStatus;
  /** The payer's wallet: an EVM address or a Solana address. */
  fromAddress: string;
  merchantDomain: string;
  metadata: Record<string, unknown> | null;
  txHash: string | null;
  cardId: string | null;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
  quote: Quote;
  rail: TokenRail;
}
