import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { CreateQuoteDto } from './dto/create-quote.dto';
import { QuotesRepository } from './quotes.repository';
import { QuoteMapper } from './quote.mapper';
import { FiatToCryptoService } from '../rates/fiat-to-crypto.service';
import { VirtualCardService } from '../virtual-card/virtual-card.service';
import { Quote } from './interfaces/quote.interface';
import { QuoteExpiredException } from './exceptions/quote-expired.exception';
import { QuoteAlreadyConsumedException } from './exceptions/quote-already-consumed.exception';
import { UnsupportedCardCurrencyException } from './exceptions/unsupported-card-currency.exception';
import { TokenBlockedException } from './exceptions/token-blocked.exception';
import { CoinGeckoService } from '../rates/coingecko.service';
import { JupiterService } from '../jupiter/jupiter.service';
import { TokenSafetyService } from '../wallet-tokens/token-safety.service';
import { isSolanaAddress, USDC_MINT } from '../solana/solana.constant';
import Decimal from 'decimal.js';

const QUOTE_TTL_MINUTES = 15;
const USDC_DECIMALS = 6;

interface CryptoCost {
  cryptoAmount: string;
  rate: string;
  priceImpact: string | null;
  settlementAmount: string | null;
}

@Injectable()
export class QuotesService {
  constructor(
    private readonly quotesRepository: QuotesRepository,
    private readonly fiatToCryptoService: FiatToCryptoService,
    private readonly virtualCardService: VirtualCardService,
    private readonly coinGecko: CoinGeckoService,
    private readonly jupiter: JupiterService,
    private readonly tokenSafety: TokenSafetyService,
  ) {}

  async create(dto: CreateQuoteDto): Promise<Quote> {
    if (dto.currencyCode !== 'USD') {
      throw new UnsupportedCardCurrencyException(dto.currencyCode);
    }

    const cardCost = await this.virtualCardService.getCost(dto.amount);
    const { cryptoAmount, rate, priceImpact, settlementAmount } =
      isSolanaAddress(dto.tokenId)
        ? await this.solanaCost(cardCost.total, dto.tokenId)
        : {
            ...(await this.fiatToCryptoService.convert(
              cardCost.total,
              dto.currencyCode,
              dto.tokenId,
            )),
            priceImpact: null,
            settlementAmount: null,
          };

    const expiresAt = new Date(Date.now() + QUOTE_TTL_MINUTES * 60 * 1000);

    const quote = await this.quotesRepository.create({
      id: `qt_${uuidv4()}`,
      amount: dto.amount,
      currencyCode: dto.currencyCode,
      cardFee: cardCost.fee,
      cryptoAmount,
      rate,
      tokenId: dto.tokenId,
      priceImpact,
      settlementAmount,
      expiresAt,
    });

    return QuoteMapper.toDomain(quote);
  }

  /**
   * What a Solana token costs for a USD total. CoinGecko prices the USDC Pear
   * must receive and decides whether the token is safe; Jupiter only finds
   * how much of the token swaps to exactly that USDC.
   */
  private async solanaCost(
    usdTotal: string,
    mint: string,
  ): Promise<CryptoCost> {
    const { cryptoAmount: usdcAmount } = await this.fiatToCryptoService.convert(
      usdTotal,
      'USD',
      'usd-coin',
    );
    const usdcRaw = BigInt(
      new Decimal(usdcAmount)
        .times(10 ** USDC_DECIMALS)
        .toDecimalPlaces(0, Decimal.ROUND_UP)
        .toFixed(),
    );

    const settlementAmount = fromRaw(usdcRaw, USDC_DECIMALS);
    if (mint === USDC_MINT) {
      return {
        cryptoAmount: settlementAmount,
        rate: new Decimal(usdTotal).dividedBy(settlementAmount).toFixed(),
        priceImpact: null,
        settlementAmount,
      };
    }

    const market = (await this.coinGecko.getSolanaTokens([mint])).get(mint);
    const safety = await this.tokenSafety.check(mint, market);
    if (safety.verdict === 'blocked' || !market) {
      throw new TokenBlockedException(safety.reasons);
    }

    const swap = await this.jupiter.quoteExactOut(mint, USDC_MINT, usdcRaw);
    const cryptoAmount = fromRaw(swap.inAmount, market.decimals);
    return {
      cryptoAmount,
      rate: new Decimal(usdTotal).dividedBy(cryptoAmount).toFixed(),
      priceImpact: swap.priceImpact.toString(),
      settlementAmount,
    };
  }

  async findOne(id: string): Promise<Quote> {
    const quote = await this.quotesRepository.findOne(id);
    return QuoteMapper.toDomain(quote);
  }

  async findActive(id: string): Promise<Quote> {
    const quote = await this.findOne(id);
    if (quote.consumedAt) throw new QuoteAlreadyConsumedException();
    if (new Date() > quote.expiresAt) throw new QuoteExpiredException();
    return quote;
  }

  async markConsumed(id: string): Promise<void> {
    await this.quotesRepository.update(id, { consumedAt: new Date() });
  }
}

function fromRaw(rawAmount: bigint, decimals: number): string {
  return new Decimal(rawAmount.toString())
    .dividedBy(new Decimal(10).pow(decimals))
    .toFixed();
}
