import { Injectable } from '@nestjs/common';
import { CoinGeckoService } from '../rates/coingecko.service';
import { type OnchainToken } from '../rates/interfaces/onchain-token.interface';
import {
  type SafetyReason,
  type TokenSafety,
} from './interfaces/token-safety.interface';
import { SAFETY_RULES, TRUSTED_MINTS } from './wallet-tokens.constant';

/** Decides from CoinGecko data whether Pear takes a token. */
@Injectable()
export class TokenSafetyService {
  constructor(private readonly coinGecko: CoinGeckoService) {}

  async check(
    mint: string,
    market: OnchainToken | undefined,
  ): Promise<TokenSafety> {
    if (TRUSTED_MINTS.has(mint)) {
      return { verdict: 'trusted', reasons: [], facts: null };
    }
    if (!market || market.priceUsd === null) {
      return { verdict: 'blocked', reasons: ['no_market_data'], facts: null };
    }

    const info = await this.coinGecko.getSolanaTokenInfo(mint);
    const facts = { ...info, liquidityUsd: market.liquidityUsd };

    const blocking: SafetyReason[] = [];
    if (info.isHoneypot) blocking.push('honeypot');
    // Some legitimate tokens keep a freeze authority on purpose (PYUSD for
    // compliance, bridged tokens like RENDER). Only unverified ones are blocked.
    if (info.freezeAuthority && !info.verified) {
      blocking.push('freeze_authority');
    }
    if ((market.liquidityUsd ?? 0) < SAFETY_RULES.minLiquidityUsd) {
      blocking.push('low_liquidity');
    }
    if (blocking.length > 0) {
      return { verdict: 'blocked', reasons: blocking, facts };
    }

    const warnings: SafetyReason[] = [];
    if ((info.top10HoldersPct ?? 0) > SAFETY_RULES.maxTop10HoldersPct) {
      warnings.push('top_holders');
    }
    if (info.freezeAuthority) warnings.push('freeze_authority');
    if (info.mintAuthority) warnings.push('mint_authority');
    if (info.gtScore !== null && info.gtScore < SAFETY_RULES.minGtScore) {
      warnings.push('low_score');
    }

    return {
      verdict: warnings.length > 0 ? 'warning' : 'passed',
      reasons: warnings,
      facts,
    };
  }
}
