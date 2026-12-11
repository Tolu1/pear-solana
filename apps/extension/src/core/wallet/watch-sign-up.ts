import {
  onSignUpResult,
  takeSignUpResult,
} from "@/lib/browser/sign-up-window";
import { useWalletStore } from "@/stores/wallet.store";

async function applySignUpResult() {
  const result = await takeSignUpResult();
  if (!result) return;
  const { setConnected, setSigningUp } = useWalletStore.getState();
  if (result.status === "connected") {
    setConnected(result.address, result.walletName);
  } else {
    setSigningUp(false);
  }
}

// Picks up the sign-up page's result, including one that arrived while the
// side panel was hidden. Returns a function that stops watching.
export function watchSignUp(): () => void {
  void applySignUpResult();
  return onSignUpResult(() => void applySignUpResult());
}
