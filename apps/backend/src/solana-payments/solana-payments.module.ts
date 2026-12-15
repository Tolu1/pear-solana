import { Module } from '@nestjs/common';
import { JupiterModule } from '../jupiter/jupiter.module';
import { SolanaModule } from '../solana/solana.module';
import { RatesModule } from '../rates/rates.module';
import { SolanaPaymentsService } from './solana-payments.service';

@Module({
  imports: [JupiterModule, SolanaModule, RatesModule],
  providers: [SolanaPaymentsService],
  exports: [SolanaPaymentsService],
})
export class SolanaPaymentsModule {}
