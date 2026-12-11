import { requestSignUpWindow } from "@/lib/browser/sign-up-window";
import { useWalletStore } from "@/stores/wallet.store";

// Opens Pear's sign-up page, where the wallet connects to Pear itself rather
// than to whatever site is in the tab. The result arrives through
// watchSignUp.
export async function connectWallet(): Promise<void> {
  useWalletStore.getState().setSigningUp(true);
  await requestSignUpWindow();
}
