/** Safety facts about a token. `null` means CoinGecko does not know. */
export interface TokenInfo {
  gtScore: number | null;
  /** CoinGecko has verified the token's identity. */
  verified: boolean;
  mintAuthority: boolean | null;
  freezeAuthority: boolean | null;
  isHoneypot: boolean | null;
  top10HoldersPct: number | null;
}
