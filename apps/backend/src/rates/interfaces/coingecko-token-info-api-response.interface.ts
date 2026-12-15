export interface CoinGeckoTokenInfoApiResponse {
  data: {
    attributes: {
      gt_score: number | null;
      gt_verified: boolean | null;
      mint_authority: string | null;
      freeze_authority: string | null;
      is_honeypot: string | null;
      holders: {
        distribution_percentage: { top_10: string | null } | null;
      } | null;
    };
  };
}
