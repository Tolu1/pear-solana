import { queryClient } from "@/lib/query-client";
import { walletTokenKeys } from "@/lib/query-keys";
import { useWalletStore } from "@/stores/wallet.store";
import { usePayTokenStore } from "@/stores/pay-token.store";
import { useDetectedPaymentStore } from "@/stores/detected-payment.store";
import { usePaymentScreenStore } from "@/stores/payment-screen.store";
import { quotePayment } from "@/core/payment/quote-payment";
import type { WalletToken } from "@/interfaces/wallet-token";

/**
 * The person picked a token. Blocked tokens are refused; risky ones wait for
 * confirmation; anything else becomes the token Pear pays with.
 */
export async function choosePayToken(mint: string): Promise<void> {
  const token = findToken(mint);
  if (!token || token.verdict === "blocked") return;

  if (token.verdict === "warning") {
    usePayTokenStore.getState().setPendingMint(mint);
    return;
  }
  await applyPayToken(mint);
}

/** The person accepted the risk of the token waiting for confirmation. */
export async function confirmPayToken(): Promise<void> {
  const { pendingMint } = usePayTokenStore.getState();
  if (pendingMint) await applyPayToken(pendingMint);
}

export async function dismissPayToken(): Promise<void> {
  usePayTokenStore.getState().setPendingMint(null);
}

function findToken(mint: string): WalletToken | undefined {
  const { address } = useWalletStore.getState();
  return queryClient
    .getQueryData<WalletToken[]>(walletTokenKeys.of(address))
    ?.find((token) => token.mint === mint);
}

async function applyPayToken(mint: string): Promise<void> {
  usePayTokenStore.getState().setChosenMint(mint);

  // Re-price a payment already on screen in the new token.
  const { payment } = useDetectedPaymentStore.getState();
  const { screen, setScreen } = usePaymentScreenStore.getState();
  if (payment && screen === "detected") {
    setScreen("scanning");
    if (await quotePayment(payment)) setScreen("detected");
  }
}
