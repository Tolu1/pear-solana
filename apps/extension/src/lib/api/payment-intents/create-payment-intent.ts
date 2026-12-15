import { api } from "@/lib/api";
import type { BodyParams } from "@/lib/api/types";
import { unwrap } from "@/lib/api/utils/unwrap";
import type { PaymentIntent } from "@/interfaces/payment-intent";

export async function createPaymentIntent(
  body: BodyParams<"/v1/payment-intents">,
): Promise<PaymentIntent> {
  return mapper(await fetcher(body));
}

async function fetcher(body: BodyParams<"/v1/payment-intents">) {
  return unwrap(api.POST("/v1/payment-intents", { body }));
}

function mapper(data: Awaited<ReturnType<typeof fetcher>>): PaymentIntent {
  return {
    id: data.id,
    quoteId: data.quote.id,
    railId: data.rail.id,
    status: data.status,
    amount: data.quote.amount,
    currencyCode: String(data.quote.currencyCode),
    cryptoAmount: data.quote.cryptoAmount,
    tokenId: data.quote.tokenId,
    fromAddress: data.fromAddress,
    merchantDomain: data.merchantDomain,
    metadata: data.metadata,
    expiresAt: new Date(data.expiresAt),
    createdAt: new Date(data.createdAt),
  };
}
