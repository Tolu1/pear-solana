import { Test } from '@nestjs/testing';
import { TokenSafetyService } from './token-safety.service';
import { CoinGeckoService } from '../rates/coingecko.service';
import { type OnchainToken } from '../rates/interfaces/onchain-token.interface';
import { type TokenInfo } from '../rates/interfaces/token-info.interface';
import { USDC_MINT, WRAPPED_SOL_MINT } from '../solana/solana.constant';
import { createMock, DeepMocked } from '../../test/utils/create-mock';

const MINT = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';

function market(overrides: Partial<OnchainToken> = {}): OnchainToken {
  return {
    mint: MINT,
    name: 'dogwifhat',
    symbol: '$WIF',
    decimals: 6,
    imageUrl: null,
    priceUsd: 0.11,
    liquidityUsd: 2_300_000,
    ...overrides,
  };
}

function info(overrides: Partial<TokenInfo> = {}): TokenInfo {
  return {
    gtScore: 84,
    verified: false,
    mintAuthority: false,
    freezeAuthority: false,
    isHoneypot: null,
    top10HoldersPct: 45,
    ...overrides,
  };
}

describe('TokenSafetyService', () => {
  let service: TokenSafetyService;
  let coinGecko: DeepMocked<CoinGeckoService>;

  beforeEach(async () => {
    coinGecko = createMock<CoinGeckoService>();
    const moduleRef = await Test.createTestingModule({
      providers: [
        TokenSafetyService,
        { provide: CoinGeckoService, useValue: coinGecko },
      ],
    }).compile();
    service = moduleRef.get(TokenSafetyService);
  });

  it.each([USDC_MINT, WRAPPED_SOL_MINT])(
    'trusts %s without checking',
    async (mint) => {
      const safety = await service.check(mint, undefined);
      expect(safety.verdict).toBe('trusted');
      expect(coinGecko.getSolanaTokenInfo).not.toHaveBeenCalled();
    },
  );

  it('blocks a token CoinGecko has no price for', async () => {
    const safety = await service.check(MINT, undefined);
    expect(safety).toMatchObject({
      verdict: 'blocked',
      reasons: ['no_market_data'],
    });
  });

  it('passes a token with nothing found', async () => {
    coinGecko.getSolanaTokenInfo.mockResolvedValue(info());
    const safety = await service.check(MINT, market());
    expect(safety).toMatchObject({ verdict: 'passed', reasons: [] });
  });

  it('blocks a honeypot, a freeze authority and thin liquidity', async () => {
    coinGecko.getSolanaTokenInfo.mockResolvedValue(
      info({ isHoneypot: true, freezeAuthority: true }),
    );
    const safety = await service.check(MINT, market({ liquidityUsd: 9_999 }));
    expect(safety.verdict).toBe('blocked');
    expect(safety.reasons).toEqual([
      'honeypot',
      'freeze_authority',
      'low_liquidity',
    ]);
  });

  it('only warns about a freeze authority on a CoinGecko-verified token', async () => {
    coinGecko.getSolanaTokenInfo.mockResolvedValue(
      info({ freezeAuthority: true, verified: true }),
    );
    const safety = await service.check(MINT, market());
    expect(safety).toMatchObject({
      verdict: 'warning',
      reasons: ['freeze_authority'],
    });
  });

  it('warns on concentrated holders, a mint authority and a low score', async () => {
    coinGecko.getSolanaTokenInfo.mockResolvedValue(
      info({ top10HoldersPct: 62, mintAuthority: true, gtScore: 20 }),
    );
    const safety = await service.check(MINT, market());
    expect(safety.verdict).toBe('warning');
    expect(safety.reasons).toEqual([
      'top_holders',
      'mint_authority',
      'low_score',
    ]);
  });

  it('does not warn when CoinGecko does not know the score', async () => {
    coinGecko.getSolanaTokenInfo.mockResolvedValue(info({ gtScore: null }));
    const safety = await service.check(MINT, market());
    expect(safety.verdict).toBe('passed');
  });
});
