export interface CoinGeckoOnchainTokensApiResponse {
  data: {
    attributes: {
      address: string;
      name: string;
      symbol: string;
      decimals: number;
      image_url: string | null;
      price_usd: string | null;
      total_reserve_in_usd: string | null;
    };
  }[];
}
