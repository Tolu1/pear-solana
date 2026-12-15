import { Inject, Injectable } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { ConfigService } from '@nestjs/config';
import { type CoinGeckoApiResponse } from './interfaces/coingecko-api-response.interface';
import { type CoinGeckoOnchainTokensApiResponse } from './interfaces/coingecko-onchain-tokens-api-response.interface';
import { type CoinGeckoTokenInfoApiResponse } from './interfaces/coingecko-token-info-api-response.interface';
import { type OnchainToken } from './interfaces/onchain-token.interface';
import { type TokenInfo } from './interfaces/token-info.interface';

const PRICE_TTL_MS = 30_000;
const TOKEN_INFO_TTL_MS = 10 * 60_000;
/** Most addresses the multi-token endpoint takes in one call. */
const MULTI_TOKEN_LIMIT = 30;

@Injectable()
export class CoinGeckoService {
  private readonly baseUrl = 'https://pro-api.coingecko.com/api/v3';

  constructor(
    private readonly configService: ConfigService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  async getPrice(coinId: string, currencyCode: string): Promise<string> {
    const cacheKey = `coingecko:${coinId}:${currencyCode.toLowerCase()}`;
    const cached = await this.cache.get<string>(cacheKey);
    if (cached) return cached;

    const data = await this.get<CoinGeckoApiResponse>(
      `/coins/${coinId}?market_data=true&localization=false&tickers=false&community_data=false&developer_data=false&sparkline=false`,
    );
    const price = data.market_data.current_price[currencyCode.toLowerCase()];

    if (!price) {
      throw new Error(`Price not available for ${coinId} in ${currencyCode}`);
    }

    const priceStr = price.toString();
    await this.cache.set(cacheKey, priceStr, PRICE_TTL_MS);
    return priceStr;
  }

  /** Name, price and liquidity of Solana tokens. Tokens CoinGecko doesn't know are left out. */
  async getSolanaTokens(mints: string[]): Promise<Map<string, OnchainToken>> {
    const tokens = new Map<string, OnchainToken>();
    const missing: string[] = [];

    for (const mint of mints) {
      const cached = await this.cache.get<OnchainToken>(
        `coingecko:onchain:${mint}`,
      );
      if (cached) tokens.set(mint, cached);
      else missing.push(mint);
    }

    for (let i = 0; i < missing.length; i += MULTI_TOKEN_LIMIT) {
      const chunk = missing.slice(i, i + MULTI_TOKEN_LIMIT);
      const data = await this.get<CoinGeckoOnchainTokensApiResponse>(
        `/onchain/networks/solana/tokens/multi/${chunk.join(',')}`,
      );
      for (const { attributes } of data.data) {
        const token: OnchainToken = {
          mint: attributes.address,
          name: attributes.name,
          symbol: attributes.symbol,
          decimals: attributes.decimals,
          imageUrl: attributes.image_url,
          priceUsd: toNumber(attributes.price_usd),
          liquidityUsd: toNumber(attributes.total_reserve_in_usd),
        };
        tokens.set(token.mint, token);
        await this.cache.set(
          `coingecko:onchain:${token.mint}`,
          token,
          PRICE_TTL_MS,
        );
      }
    }

    return tokens;
  }

  /** Holder spread, authorities, honeypot flag and GeckoTerminal score of a Solana token. */
  async getSolanaTokenInfo(mint: string): Promise<TokenInfo> {
    const cacheKey = `coingecko:onchain-info:${mint}`;
    const cached = await this.cache.get<TokenInfo>(cacheKey);
    if (cached) return cached;

    const { data } = await this.get<CoinGeckoTokenInfoApiResponse>(
      `/onchain/networks/solana/tokens/${mint}/info`,
    );
    const { attributes } = data;
    const info: TokenInfo = {
      gtScore: attributes.gt_score,
      verified: attributes.gt_verified === true,
      mintAuthority: toFlag(attributes.mint_authority),
      freezeAuthority: toFlag(attributes.freeze_authority),
      isHoneypot: toFlag(attributes.is_honeypot),
      top10HoldersPct: toNumber(
        attributes.holders?.distribution_percentage?.top_10 ?? null,
      ),
    };

    await this.cache.set(cacheKey, info, TOKEN_INFO_TTL_MS);
    return info;
  }

  private async get<T>(path: string): Promise<T> {
    const apiKey = this.configService.get<string>('COINGECKO_API_KEY');
    const response = await fetch(`${this.baseUrl}${path}`, {
      headers: {
        accept: 'application/json',
        ...(apiKey && { 'x-cg-pro-api-key': apiKey }),
      },
    });

    if (!response.ok) {
      throw new Error(
        `CoinGecko API returned ${response.status}: ${response.statusText}`,
      );
    }

    return (await response.json()) as T;
  }
}

function toNumber(value: string | null): number | null {
  if (value === null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/** CoinGecko answers "yes", "no" or "unknown". */
function toFlag(value: string | null): boolean | null {
  if (value === 'yes') return true;
  if (value === 'no') return false;
  return null;
}
