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
  };
}

type Register = (...wallets: StandardWallet[]) => () => void;

function isSolanaWallet(wallet: StandardWallet) {
  return (
    wallet.chains.some((chain) => chain.startsWith("solana:")) &&
    "standard:connect" in wallet.features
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

// Resolves with the wallet's address, or null when the user cancels.
export async function connectSolanaWallet(
  wallet: StandardWallet,
): Promise<string | null> {
  const connect = wallet.features["standard:connect"];
  if (!connect) return null;
  try {
    const { accounts } = await connect.connect();
    return accounts[0]?.address ?? null;
  } catch {
    return null;
  }
}
