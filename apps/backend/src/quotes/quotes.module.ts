import { Module } from '@nestjs/common';
import { QuotesService } from './quotes.service';
import { QuotesController } from './quotes.controller';
import { QuotesRepository } from './quotes.repository';
import { RatesModule } from '../rates/rates.module';
import { TokensModule } from '../tokens/tokens.module';
import { VirtualCardModule } from '../virtual-card/virtual-card.module';
import { JupiterModule } from '../jupiter/jupiter.module';
import { WalletTokensModule } from '../wallet-tokens/wallet-tokens.module';

@Module({
  imports: [
    RatesModule,
    TokensModule,
    VirtualCardModule,
    JupiterModule,
    WalletTokensModule,
  ],
  controllers: [QuotesController],
  providers: [QuotesService, QuotesRepository],
  exports: [QuotesService],
})
export class QuotesModule {}
