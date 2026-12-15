import { createQuote } from "@/lib/api/quotes/create-quote";
import { resolvePayToken } from "@/core/wallet/resolve-pay-token";
import { useQuoteStore } from "@/stores/quote.store";
import { usePaymentScreenStore } from "@/stores/payment-screen.store";
import type { DetectedPayment } from "@/interfaces/detected-payment";

/** Above this, the swap loses too much to price impact and Pear says so. */
const MAX_PRICE_IMPACT = 0.02;

/**
 * Prices a detected payment in the token Pear pays with. Returns false, with
 * the reason on the warning screen, when there is nothing to pay with or the
 * token can't be priced.
 */
export async function quotePayment(payment: DetectedPayment): Promise<boolean> {
  const { setQuote } = useQuoteStore.getState();
  const { setScreen, setWarning } = usePaymentScreenStore.getState();

  const token = await resolvePayToken();
  if (!token) {
    setQuote(null);
    setWarning(
      "Your wallet has no tokens Pear can pay with. Add SOL or USDC, then try again.",
    );
    setScreen("warning");
    return false;
  }

  try {
    const quote = await createQuote({
      amount: payment.amount,
      currencyCode: payment.currencyCode as "NGN" | "USD",
      tokenId: token.mint,
    });
    setQuote(quote, {
      symbol: token.symbol,
      priceUsd: token.priceUsd,
      enough: Number(quote.cryptoAmount) <= Number(token.spendableAmount),
      highPriceImpact: (quote.priceImpact ?? 0) > MAX_PRICE_IMPACT,
    });
    return true;
  } catch (error) {
    // SOL and USDC always price; a failure for them is unexpected.
    if (token.verdict === "trusted") throw error;
    setQuote(null);
    setWarning(
      `Pear can't price ${token.symbol} right now. Choose another token, then try again.`,
    );
    setScreen("warning");
    return false;
  }
}
