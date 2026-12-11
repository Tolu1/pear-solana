// Finds Solana wallets through the Wallet Standard, the interface Phantom,
// Solflare, Backpack and others register on every web page.

export interface StandardWallet {
  name: string;
  icon: string;
  chains: readonly string[];
  features: {
    "standard:connect"?: {
      connect: () => Promise<{ accounts: readonly { address: string }[] }>;
    };
    "solana:signAndSendTransaction"?: unknown;
    "solana:signTransaction"?: unknown;
  };
}

export type ConnectResult =
  | { status: "connected"; address: string }
  | { status: "rejected" }
  | { status: "failed" };

type Register = (...wallets: StandardWallet[]) => () => void;

// Only wallets that can connect and sign a Solana payment: one that can sign
// up but not pay would fail the user later, at checkout.
function isSolanaWallet(wallet: StandardWallet) {
  return (
    wallet.chains.some((chain) => chain.startsWith("solana:")) &&
    "standard:connect" in wallet.features &&
    ("solana:signAndSendTransaction" in wallet.features ||
      "solana:signTransaction" in wallet.features)
  );
}

// Wallets report a cancelled request with code 4001 or a "rejected" error;
// anything else (a locked wallet, a request already waiting) is not the user
// saying no.
function isUserRejection(error: unknown) {
  const { code, name, message } = (error ?? {}) as {
    code?: unknown;
    name?: unknown;
    message?: unknown;
  };
  return (
    code === 4001 ||
    /reject|denied|declined|cancel/i.test(`${String(name)} ${String(message)}`)
  );
}

// Calls onChange with every Solana wallet found so far, including wallets
// that load after the page. Returns a function that stops listening.
export function watchSolanaWallets(
  onChange: (wallets: StandardWallet[]) => void,
): () => void {
  const found = new Map<string, StandardWallet>();
  const register: Register = (...wallets) => {
    for (const wallet of wallets) {
      if (isSolanaWallet(wallet)) found.set(wallet.name, wallet);
    }
    onChange([...found.values()]);
    return () => {};
  };

  const onRegister = (event: Event) => {
    const callback = (event as CustomEvent<(api: { register: Register }) => void>)
      .detail;
    callback({ register });
  };

  window.addEventListener("wallet-standard:register-wallet", onRegister);
  window.dispatchEvent(
    new CustomEvent("wallet-standard:app-ready", { detail: { register } }),
  );
  onChange([...found.values()]);

  return () =>
    window.removeEventListener("wallet-standard:register-wallet", onRegister);
}

export async function connectSolanaWallet(
  wallet: StandardWallet,
): Promise<ConnectResult> {
  const connect = wallet.features["standard:connect"];
  if (!connect) return { status: "failed" };
  try {
    const { accounts } = await connect.connect();
    const address = accounts[0]?.address;
    return address ? { status: "connected", address } : { status: "rejected" };
  } catch (error) {
    return isUserRejection(error)
      ? { status: "rejected" }
      : { status: "failed" };
  }
}
