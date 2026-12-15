import { api } from "@/lib/api";
import { unwrap } from "@/lib/api/utils/unwrap";
import type { WalletToken } from "@/interfaces/wallet-token";

/** The wallet's tokens, priced and checked by CoinGecko on Pear's backend. */
export async function getWalletTokens(address: string): Promise<WalletToken[]> {
  return mapper(await fetcher(address));
}

async function fetcher(address: string) {
  return unwrap(
    api.GET("/v1/wallets/{address}/tokens", {
      params: { path: { address } },
    }),
  );
}

function mapper(data: Awaited<ReturnType<typeof fetcher>>): WalletToken[] {
  return data.map((token) => ({
    mint: token.mint,
    symbol: token.symbol.replace(/^\$/, ""),
    name: token.name,
    imageUrl: token.imageUrl,
    amount: token.amount,
    spendableAmount: token.spendableAmount,
    priceUsd: token.priceUsd,
    valueUsd: token.valueUsd,
    verdict: token.safety.verdict,
    reasons: token.safety.reasons,
    facts: token.safety.facts,
  }));
}
