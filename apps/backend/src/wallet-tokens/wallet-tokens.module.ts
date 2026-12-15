import { Module } from '@nestjs/common';
import { SolanaModule } from '../solana/solana.module';
import { RatesModule } from '../rates/rates.module';
import { WalletTokensController } from './wallet-tokens.controller';
import { WalletTokensService } from './wallet-tokens.service';
import { TokenSafetyService } from './token-safety.service';

@Module({
  imports: [SolanaModule, RatesModule],
  controllers: [WalletTokensController],
  providers: [WalletTokensService, TokenSafetyService],
  exports: [TokenSafetyService],
})
export class WalletTokensModule {}
