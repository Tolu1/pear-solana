import { useDetectedPaymentStore } from "@/stores/detected-payment.store";
import { useQuoteStore } from "@/stores/quote.store";
import { usePaymentIntentStore } from "@/stores/payment-intent.store";
import { usePaymentScreenStore } from "@/stores/payment-screen.store";
import { useWalletStore } from "@/stores/wallet.store";
import { getActiveTab } from "@/lib/browser/get-active-tab";
import { captureScreenshot } from "@/lib/browser/capture-screenshot";
import { runInPage } from "@/lib/browser/run-in-page";
import { assertNoUserActionRequired } from "@/lib/ai/automation/assert-no-user-action-required";
import { createPaymentIntent } from "@/lib/api/payment-intents/create-payment-intent";
import { getSolanaTransaction } from "@/lib/api/payment-intents/get-solana-transaction";
import { submitPaymentIntent } from "@/lib/api/payment-intents/submit-payment-intent";
import { signAndSendInPage } from "@/lib/wallet/sign-and-send-in-page";
import { startCheckout } from "@/lib/ai/checkout/start-checkout";
import { createAgent } from "@/lib/agent/create-agent";

const SOLANA_RAIL_ID = "usdc-solana";

export async function makePayment(): Promise<void> {
  const { payment } = useDetectedPaymentStore.getState();
  const { quote } = useQuoteStore.getState();
  const { address, walletName } = useWalletStore.getState();
  const { setIntent, setTransactionUrl } = usePaymentIntentStore.getState();
  const { setScreen, setError } = usePaymentScreenStore.getState();

  if (!payment || !quote || !address || !walletName) {
    throw new Error("Missing payment context");
  }

  const tab = await getActiveTab();
  if (!tab.id) throw new Error("No active tab found");

  setScreen("checking");
  const screenshot = await captureScreenshot();
  await assertNoUserActionRequired({ url: tab.url ?? "", screenshot });

  const intent = await createPaymentIntent({
    quoteId: quote.id,
    railId: SOLANA_RAIL_ID,
    fromAddress: address,
    merchantDomain: payment.merchantDomain,
  });
  setIntent(intent);

  // One transaction: swap the payer's token and deliver exactly the USDC owed
  // to Pear. Built by Pear's backend, signed in the person's own wallet.
  let transaction: string;
  try {
    transaction = await getSolanaTransaction(intent.id);
  } catch {
    setError("The price moved since your quote. Tap Refresh, then pay again.");
    setScreen("failed");
    return;
  }

  setScreen("confirming");
  const result = await runInPage(tab.id, signAndSendInPage, [
    walletName,
    address,
    transaction,
  ]);

  if (result.status !== "sent") {
    setError(signingError(result.status, walletName, address));
    setScreen("failed");
    return;
  }
  setTransactionUrl(`https://solscan.io/tx/${result.signature}`);

  setScreen("processing");
  try {
    await submitPaymentIntent({ id: intent.id }, { txHash: result.signature });
  } catch (error) {
    console.warn("[payment] the backend couldn't verify the payment:", error);
    setError(
      "Your payment was sent but couldn't be verified. Please contact support.",
    );
    setScreen("failed");
    return;
  }

  // apps/ai sets up the agent session (fetches the card, links the intent) and
  // completes the intent itself when the agent finishes.
  const { sessionId } = await startCheckout({ intentId: intent.id });
  const agent = createAgent(tab.id, null);
  const outcome = await agent.run(sessionId);

  if (outcome.status === "done") {
    setScreen("succeeded");
  } else {
    setError(outcome.reason);
    setScreen("failed");
  }
}

function signingError(
  status: "no-wallet" | "wrong-account" | "rejected" | "failed",
  walletName: string,
  address: string,
): string {
  const short = `${address.slice(0, 4)}…${address.slice(-4)}`;
  switch (status) {
    case "no-wallet":
      return `${walletName} isn't available on this page. Reload the store page and try again.`;
    case "wrong-account":
      return `Switch ${walletName} to the account ${short}, then try again.`;
    case "rejected":
      return `You cancelled in ${walletName}. Nothing was paid.`;
    case "failed":
      return `${walletName} couldn't send the payment. Nothing was paid.`;
  }
}
