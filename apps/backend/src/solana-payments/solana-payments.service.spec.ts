import { Test } from '@nestjs/testing';
import { SolanaPaymentsService } from './solana-payments.service';
import { JupiterService } from '../jupiter/jupiter.service';
import { SolanaRpcService } from '../solana/solana-rpc.service';
import { CoinGeckoService } from '../rates/coingecko.service';
import { PEAR_SOLANA_WALLET, USDC_MINT } from '../solana/solana.constant';
import { TransferFailedException } from '../blockchain/exceptions/transfer-failed.exception';
import { TransferMismatchException } from '../blockchain/exceptions/transfer-mismatch.exception';
import { PriceMovedException } from './exceptions/price-moved.exception';
import { createMock, DeepMocked } from '../../test/utils/create-mock';

const PAYER = '6Yh9zxU31jEDeMy7qSTn3wx2BezHuKffwuzFd8w58N2k';
const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

function confirmed(feePayer: string, pearUsdcChange: bigint, succeeded = true) {
  return {
    succeeded,
    feePayer,
    tokenBalanceChange: (owner: string, mint: string) =>
      owner === PEAR_SOLANA_WALLET && mint === USDC_MINT ? pearUsdcChange : 0n,
  };
}

describe('SolanaPaymentsService', () => {
  let service: SolanaPaymentsService;
  let jupiter: DeepMocked<JupiterService>;
  let solanaRpc: DeepMocked<SolanaRpcService>;
  let coinGecko: DeepMocked<CoinGeckoService>;

  beforeEach(async () => {
    jupiter = createMock<JupiterService>();
    solanaRpc = createMock<SolanaRpcService>();
    coinGecko = createMock<CoinGeckoService>();
    const moduleRef = await Test.createTestingModule({
      providers: [
        SolanaPaymentsService,
        { provide: JupiterService, useValue: jupiter },
        { provide: SolanaRpcService, useValue: solanaRpc },
        { provide: CoinGeckoService, useValue: coinGecko },
      ],
    }).compile();
    service = moduleRef.get(SolanaPaymentsService);
  });

  describe('assertPayment()', () => {
    it('accepts a payment that delivered at least the USDC owed', async () => {
      solanaRpc.getConfirmedTransaction.mockResolvedValue(
        confirmed(PAYER, 5_121_001n),
      );
      await expect(
        service.assertPayment('sig', PAYER, '5.121001'),
      ).resolves.toBeUndefined();
    });

    it('rejects a payment that delivered less USDC than owed', async () => {
      solanaRpc.getConfirmedTransaction.mockResolvedValue(
        confirmed(PAYER, 5_121_000n),
      );
      await expect(
        service.assertPayment('sig', PAYER, '5.121001'),
      ).rejects.toThrow(TransferMismatchException);
    });

    it('rejects a transaction someone else sent', async () => {
      solanaRpc.getConfirmedTransaction.mockResolvedValue(
        confirmed('9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM', 5_121_001n),
      );
      await expect(
        service.assertPayment('sig', PAYER, '5.121001'),
      ).rejects.toThrow(TransferMismatchException);
    });

    it('rejects a transaction that failed on chain', async () => {
      solanaRpc.getConfirmedTransaction.mockResolvedValue(
        confirmed(PAYER, 0n, false),
      );
      await expect(
        service.assertPayment('sig', PAYER, '5.121001'),
      ).rejects.toThrow(TransferFailedException);
    });
  });

  describe('buildTransaction()', () => {
    beforeEach(() => {
      coinGecko.getSolanaTokens.mockResolvedValue(
        new Map([
          [
            BONK,
            {
              mint: BONK,
              name: 'Bonk',
              symbol: 'Bonk',
              decimals: 5,
              imageUrl: null,
              priceUsd: 0.0000189,
              liquidityUsd: 1_200_000,
            },
          ],
        ]),
      );
    });

    const request = {
      payer: PAYER,
      tokenMint: BONK,
      quotedTokenAmount: '272000',
      usdcAmount: '5.121001',
    };

    it('swaps to exactly the USDC owed, delivered to Pear', async () => {
      jupiter.buildExactOutSwap.mockResolvedValue({
        quote: {
          inputMint: BONK,
          inAmount: 27_300_000_000n,
          maxInAmount: 27_436_000_000n,
          outAmount: 5_121_001n,
          priceImpact: 0.001,
        },
        transaction: 'dHg=',
      });

      await expect(service.buildTransaction(request)).resolves.toBe('dHg=');
      const [swap] = jupiter.buildExactOutSwap.mock.calls[0];
      expect(swap).toMatchObject({
        inputMint: BONK,
        outputMint: USDC_MINT,
        outAmount: 5_121_001n,
        user: PAYER,
      });
    });

    it('refuses when the token now costs over 2% more than quoted', async () => {
      jupiter.buildExactOutSwap.mockResolvedValue({
        quote: {
          inputMint: BONK,
          inAmount: 27_800_000_000n,
          maxInAmount: 27_939_000_000n,
          outAmount: 5_121_001n,
          priceImpact: 0.001,
        },
        transaction: 'dHg=',
      });

      await expect(service.buildTransaction(request)).rejects.toThrow(
        PriceMovedException,
      );
    });
  });
});
