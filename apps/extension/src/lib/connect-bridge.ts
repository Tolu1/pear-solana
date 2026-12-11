// Content script on Pear's sign-up page. The page can't reach the extension
// directly, so it posts the connected wallet here and this passes it on.

interface ConnectedMessage {
  source: "pear-connect";
  type: "connected";
  address: string;
  walletName: string;
}

function isConnectedMessage(data: unknown): data is ConnectedMessage {
  const message = data as Partial<ConnectedMessage> | null;
  return (
    message?.source === "pear-connect" &&
    message.type === "connected" &&
    typeof message.address === "string" &&
    typeof message.walletName === "string"
  );
}

window.addEventListener("message", (event) => {
  if (event.source !== window || event.origin !== window.location.origin) return;
  if (!isConnectedMessage(event.data)) return;
  chrome.runtime.sendMessage({
    type: "SIGN_UP_CONNECTED",
    address: event.data.address,
    walletName: event.data.walletName,
  });
});
