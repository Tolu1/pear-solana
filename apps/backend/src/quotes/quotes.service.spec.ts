import { Test } from '@nestjs/testing';
import { QuotesService } from './quotes.service';
import { QuotesRepository } from './quotes.repository';
import { FiatToCryptoService } from '../rates/fiat-to-crypto.service';
import { VirtualCardService } from '../virtual-card/virtual-card.service';
import { QuoteAlreadyConsumedException } from './exceptions/quote-already-consumed.exception';
import { QuoteExpiredException } from './exceptions/quote-expired.exception';
import { QuoteNotFoundException } from './exceptions/quote-not-found.exception';
import { UnsupportedCardCurrencyException } from './exceptions/unsupported-card-currency.exception';
import { createMock, DeepMocked } from '../../test/utils/create-mock';
import { makeQuote } from '../../test/factories';
import { CoinGeckoService } from '../rates/coingecko.service';
import { JupiterService } from '../jupiter/jupiter.service';
import { TokenSafetyService } from '../wallet-tokens/token-safety.service';
import { TokenBlockedException } from './exceptions/token-blocked.exception';
import { USDC_MINT } from '../solana/solana.constant';

const BONK_MINT = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const bonkMarket = {
  mint: BONK_MINT,
  name: 'Bonk',
  symbol: 'Bonk',
  decimals: 5,
  imageUrl: null,
  priceUsd: 0.0000189,
  liquidityUsd: 1_200_000,
};

describe('QuotesService', () => {
  let service: QuotesService;
  let repo: DeepMocked<QuotesRepository>;
  let fiatToCrypto: DeepMocked<FiatToCryptoService>;
  let virtualCardService: DeepMocked<VirtualCardService>;
  let coinGecko: DeepMocked<CoinGeckoService>;
  let jupiter: DeepMocked<JupiterService>;
  let tokenSafety: DeepMocked<TokenSafetyService>;

  beforeEach(async () => {
    repo = createMock<QuotesRepository>();
    fiatToCrypto = createMock<FiatToCryptoService>();
    virtualCardService = createMock<VirtualCardService>();
    coinGecko = createMock<CoinGeckoService>();
    jupiter = createMock<JupiterService>();
    tokenSafety = createMock<TokenSafetyService>();

    const moduleRef = await Test.createTestingModule({
      providers: [
        QuotesService,
        { provide: QuotesRepository, useValue: repo },
        { provide: FiatToCryptoService, useValue: fiatToCrypto },
        { provide: VirtualCardService, useValue: virtualCardService },
        { provide: CoinGeckoService, useValue: coinGecko },
        { provide: JupiterService, useValue: jupiter },
        { provide: TokenSafetyService, useValue: tokenSafety },
      ],
    }).compile();

    service = moduleRef.get(QuotesService);
  });

  describe('create()', () => {
    it('prices the card fee in, and persists the quote with a 15-minute TTL', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-05-11T12:00:00Z'));
      virtualCardService.getCost.mockResolvedValue({
        fee: '1.2',
        total: '101.2',
      });
      fiatToCrypto.convert.mockResolvedValue({
        cryptoAmount: '100.000000',
        rate: '1.00',
      });
      repo.create.mockImplementation((data) =>
        Promise.resolve({
          ...data,
          metadata: null,
          consumedAt: null,
          createdAt: new Date('2026-05-11T12:00:00Z'),
        } as Awaited<ReturnType<QuotesRepository['create']>>),
      );

      const quote = await service.create({
        amount: '100.00',
        currencyCode: 'USD',
        tokenId: 'usd-coin',
      });

      expect(virtualCardService.getCost).toHaveBeenCalledWith('100.00');
      expect(fiatToCrypto.convert).toHaveBeenCalledWith(
        '101.2',
        'USD',
        'usd-coin',
      );
      expect(quote.cardFee).toBe('1.2');
      expect(quote.id).toMatch(/^qt_/);
      expect(quote.cryptoAmount).toBe('100.000000');
      expect(quote.rate).toBe('1.00');
      expect(quote.expiresAt.getTime()).toBe(
        new Date('2026-05-11T12:15:00Z').getTime(),
      );

      jest.useRealTimers();
    });

    it('rejects a non-USD quote before pricing it', async () => {
      await expect(
        service.create({
          amount: '50000',
          currencyCode: 'NGN',
          tokenId: 'usd-coin',
        }),
      ).rejects.toThrow(UnsupportedCardCurrencyException);
      expect(virtualCardService.getCost).not.toHaveBeenCalled();
      expect(repo.create).not.toHaveBeenCalled();
    });
  });

  describe('create() with a Solana token', () => {
    beforeEach(() => {
      virtualCardService.getCost.mockResolvedValue({
        fee: '0.12',
        total: '5.12',
      });
      fiatToCrypto.convert.mockResolvedValue({
        cryptoAmount: '5.1210001',
        rate: '0.99980',
      });
      repo.create.mockImplementation((data) =>
        Promise.resolve({
          ...data,
          consumedAt: null,
          createdAt: new Date(),
        } as Awaited<ReturnType<QuotesRepository['create']>>),
      );
    });

    it('quotes Solana USDC without a swap, rounding the USDC up', async () => {
      const quote = await service.create({
        amount: '5.00',
        currencyCode: 'USD',
        tokenId: USDC_MINT,
      });

      expect(quote.cryptoAmount).toBe('5.121001');
      expect(quote.priceImpact).toBeNull();
      expect(jupiter.quoteExactOut).not.toHaveBeenCalled();
    });

    it('asks Jupiter for the token that swaps to exactly the USDC needed', async () => {
      coinGecko.getSolanaTokens.mockResolvedValue(
        new Map([[BONK_MINT, bonkMarket]]),
      );
      tokenSafety.check.mockResolvedValue({
        verdict: 'passed',
        reasons: [],
        facts: null,
      });
      jupiter.quoteExactOut.mockResolvedValue({
        inputMint: BONK_MINT,
        inAmount: 27_200_000_000n,
        maxInAmount: 27_336_000_000n,
        outAmount: 5_121_001n,
        priceImpact: 0.0013,
      });

      const quote = await service.create({
        amount: '5.00',
        currencyCode: 'USD',
        tokenId: BONK_MINT,
      });

      expect(jupiter.quoteExactOut).toHaveBeenCalledWith(
        BONK_MINT,
        USDC_MINT,
        5_121_001n,
      );
      expect(quote.cryptoAmount).toBe('272000');
      expect(quote.priceImpact).toBe('0.0013');
    });

    it('refuses a token the CoinGecko checks block', async () => {
      coinGecko.getSolanaTokens.mockResolvedValue(
        new Map([[BONK_MINT, bonkMarket]]),
      );
      tokenSafety.check.mockResolvedValue({
        verdict: 'blocked',
        reasons: ['honeypot'],
        facts: null,
      });

      await expect(
        service.create({
          amount: '5.00',
          currencyCode: 'USD',
          tokenId: BONK_MINT,
        }),
      ).rejects.toThrow(TokenBlockedException);
      expect(jupiter.quoteExactOut).not.toHaveBeenCalled();
      expect(repo.create).not.toHaveBeenCalled();
    });
  });

  describe('findOne()', () => {
    it('returns a quote mapped to the domain shape', async () => {
      const row = {
        id: 'qt_1',
        amount: '100.00',
        currencyCode: 'USD',
        cardFee: '0',
        cryptoAmount: '100.000000',
        rate: '1.0',
        tokenId: 'usd-coin',
        priceImpact: null,
        settlementAmount: null,
        expiresAt: new Date(),
        consumedAt: null,
        createdAt: new Date(),
      };
      repo.findOne.mockResolvedValue(row);

      const quote = await service.findOne('qt_1');

      expect(quote).toEqual(row);
    });

    it('propagates QuoteNotFoundException', async () => {
      repo.findOne.mockRejectedValue(new QuoteNotFoundException());

      await expect(service.findOne('missing')).rejects.toThrow(
        QuoteNotFoundException,
      );
    });
  });

  describe('findActive()', () => {
    it('returns the quote when it is unconsumed and not expired', async () => {
      const future = new Date(Date.now() + 60_000);
      repo.findOne.mockResolvedValue(
        makeQuote({
          id: 'qt_ok',
          expiresAt: future,
          consumedAt: null,
        }) as never,
      );

      const quote = await service.findActive('qt_ok');

      expect(quote.id).toBe('qt_ok');
    });

    it('throws QuoteAlreadyConsumedException when the quote was already consumed', async () => {
      repo.findOne.mockResolvedValue(
        makeQuote({
          expiresAt: new Date(Date.now() + 60_000),
          consumedAt: new Date(),
        }) as never,
      );

      await expect(service.findActive('qt_used')).rejects.toThrow(
        QuoteAlreadyConsumedException,
      );
    });

    it('throws QuoteExpiredException when the quote has expired', async () => {
      repo.findOne.mockResolvedValue(
        makeQuote({
          expiresAt: new Date(Date.now() - 60_000),
          consumedAt: null,
        }) as never,
      );

      await expect(service.findActive('qt_old')).rejects.toThrow(
        QuoteExpiredException,
      );
    });
  });

  describe('markConsumed()', () => {
    it('updates the quote with a consumedAt timestamp', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-05-11T12:30:00Z'));

      await service.markConsumed('qt_1');

      expect(repo.update).toHaveBeenCalledWith('qt_1', {
        consumedAt: new Date('2026-05-11T12:30:00Z'),
      });

      jest.useRealTimers();
    });
  });
});
