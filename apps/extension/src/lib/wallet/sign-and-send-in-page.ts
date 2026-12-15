// Asks the person's Solana wallet to sign and send a transaction. Runs inside
// the store page (see runInPage), where wallets inject themselves, so it must
// be self-contained: no imports, nothing from outside its own body.

export type SignAndSendResult =
  | { status: "sent"; signature: string }
  | { status: "no-wallet" }
  | { status: "wrong-account" }
  | { status: "rejected" }
  | { status: "failed"; message: string };

export async function signAndSendInPage(
  walletName: string,
  address: string,
  transactionBase64: string,
): Promise<SignAndSendResult> {
  type Account = { address: string };
  type StandardWallet = {
    name: string;
    chains: readonly string[];
    features: {
      "standard:connect"?: {
        connect: () => Promise<{ accounts: readonly Account[] }>;
      };
      "solana:signAndSendTransaction"?: {
        signAndSendTransaction: (input: {
          account: Account;
          transaction: Uint8Array;
          chain: string;
        }) => Promise<readonly { signature: Uint8Array }[]>;
      };
    };
  };

  const found: StandardWallet[] = [];
  window.dispatchEvent(
    new CustomEvent("wallet-standard:app-ready", {
      detail: {
        register: (...wallets: StandardWallet[]) => {
          found.push(...wallets);
          return () => {};
        },
      },
    }),
  );
  const wallet = found.find(
    (w) =>
      w.name === walletName &&
      w.chains.some((chain) => chain.startsWith("solana:")),
  );
  const connect = wallet?.features["standard:connect"];
  const signAndSend = wallet?.features["solana:signAndSendTransaction"];
  if (!wallet || !connect || !signAndSend) return { status: "no-wallet" };

  const isRejection = (error: unknown) => {
    const { code, message } = (error ?? {}) as {
      code?: number;
      message?: string;
    };
    return (
      code === 4001 || /reject|denied|declined|cancel/i.test(message ?? "")
    );
  };

  let account: Account | undefined;
  try {
    const { accounts } = await connect.connect();
    account = accounts.find((a) => a.address === address);
  } catch (error) {
    if (isRejection(error)) return { status: "rejected" };
    return { status: "failed", message: String(error) };
  }
  if (!account) return { status: "wrong-account" };

  const transaction = Uint8Array.from(atob(transactionBase64), (c) =>
    c.charCodeAt(0),
  );

  try {
    const [output] = await signAndSend.signAndSendTransaction({
      account,
      transaction,
      chain: "solana:mainnet",
    });
    return { status: "sent", signature: toBase58(output.signature) };
  } catch (error) {
    if (isRejection(error)) return { status: "rejected" };
    return { status: "failed", message: String(error) };
  }

  function toBase58(bytes: Uint8Array): string {
    const alphabet =
      "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
    const digits = [0];
    for (const byte of bytes) {
      let carry = byte;
      for (let i = 0; i < digits.length; i++) {
        carry += digits[i] << 8;
        digits[i] = carry % 58;
        carry = (carry / 58) | 0;
      }
      while (carry > 0) {
        digits.push(carry % 58);
        carry = (carry / 58) | 0;
      }
    }
    let out = "";
    for (const byte of bytes) {
      if (byte !== 0) break;
      out += "1";
    }
    for (let i = digits.length - 1; i >= 0; i--) out += alphabet[digits[i]];
    return out;
  }
}
