// The sign-up handoff between the background worker, which owns the sign-up
// window, and the side panel, which shows the result. It lives in extension
// storage so it survives the side panel being hidden or reloaded.

export const SIGN_UP_RESULT_KEY = "pear:sign-up-result";

export type SignUpResult =
  | { status: "connected"; address: string; walletName: string }
  | { status: "closed" };

export function requestSignUpWindow(): Promise<void> {
  return chrome.runtime.sendMessage({ type: "OPEN_SIGN_UP" });
}

export async function takeSignUpResult(): Promise<SignUpResult | null> {
  const stored = await chrome.storage.local.get(SIGN_UP_RESULT_KEY);
  const result = stored[SIGN_UP_RESULT_KEY] as SignUpResult | undefined;
  if (!result) return null;
  await chrome.storage.local.remove(SIGN_UP_RESULT_KEY);
  return result;
}

export function onSignUpResult(callback: () => void): () => void {
  const listener = (
    changes: Record<string, chrome.storage.StorageChange>,
    area: string,
  ) => {
    if (area === "local" && changes[SIGN_UP_RESULT_KEY]?.newValue) callback();
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}
