import { api } from "@/lib/api";
import { unwrap } from "@/lib/api/utils/unwrap";

/** The unsigned transaction, as base64, that pays this intent on Solana. */
export async function getSolanaTransaction(id: string): Promise<string> {
  const data = await unwrap(
    api.POST("/v1/payment-intents/{id}/solana-transaction", {
      params: { path: { id } },
    }),
  );
  return data.transaction;
}
