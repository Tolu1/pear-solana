import { BadRequestException, Controller, Get, Param } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { WalletTokensService } from './wallet-tokens.service';
import { WalletTokenResponseDto } from './dto/wallet-token-response.dto';
import { isSolanaAddress } from '../solana/solana.constant';

@Controller('wallets')
export class WalletTokensController {
  constructor(private readonly walletTokensService: WalletTokensService) {}

  @Get(':address/tokens')
  @ApiOperation({
    summary: "A Solana wallet's tokens with CoinGecko prices and safety checks",
  })
  findAll(
    @Param('address') address: string,
  ): Promise<WalletTokenResponseDto[]> {
    if (!isSolanaAddress(address)) {
      throw new BadRequestException('Not a Solana address');
    }
    return this.walletTokensService.findAll(address);
  }
}
