"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  connectSolanaWallet,
  watchSolanaWallets,
  type StandardWallet,
} from "@/lib/solana/wallet-standard";

type Status = "choosing" | "connecting" | "cancelled" | "done";

// How long to wait for wallets to announce themselves before saying none
// are installed.
const WALLET_DISCOVERY_MS = 800;

export default function ConnectPage() {
  const [wallets, setWallets] = useState<StandardWallet[]>([]);
  const [discovered, setDiscovered] = useState(false);
  const [status, setStatus] = useState<Status>("choosing");

  useEffect(() => {
    const stop = watchSolanaWallets(setWallets);
    const timer = setTimeout(() => setDiscovered(true), WALLET_DISCOVERY_MS);
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, []);

  async function connect(wallet: StandardWallet) {
    setStatus("connecting");
    const address = await connectSolanaWallet(wallet);
    if (!address) {
      setStatus("cancelled");
      return;
    }
    setStatus("done");
    // Pear's extension listens for this on this page and finishes sign-up.
    window.postMessage(
      {
        source: "pear-connect",
        type: "connected",
        address,
        walletName: wallet.name,
      },
      window.location.origin,
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between bg-[#FFE566] p-5 text-[#0E140E]">
      <header className="flex items-center justify-between">
        <span className="font-astra text-[16px] font-bold tracking-[-0.08em] text-[#0E140E]/80">
          Pear
        </span>
      </header>

      <main className="flex flex-col items-center gap-2 text-center">
        <h1 className="font-astra text-[30px] leading-[normal] font-bold tracking-[-0.08em]">
          {status === "done" ? "You're in" : "Sign up to Pear"}
        </h1>
        <p className="font-astra max-w-[280px] text-[13px] leading-[normal] text-[#0E140E]/80">
          {status === "done"
            ? "Taking you back to Pear…"
            : status === "connecting"
              ? "Approve in your wallet to finish."
              : "Choose your Solana wallet. It will ask you to connect to Pear."}
        </p>
      </main>

      <div className="flex flex-col gap-2">
        {status === "cancelled" ? (
          <p className="font-astra text-center text-[12px] text-red-900">
            You cancelled in your wallet. Choose a wallet to try again.
          </p>
        ) : null}

        {status === "connecting" ? (
          <div className="flex h-[40px] items-center justify-center">
            <Loader2 className="animate-spin" />
          </div>
        ) : null}

        {status === "choosing" || status === "cancelled"
          ? wallets.map((wallet) => (
              <button
                key={wallet.name}
                onClick={() => connect(wallet)}
                className="font-astra flex h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-[#151504] text-[14px] font-bold text-[#FFFFFD]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={wallet.icon} alt="" className="size-5" />
                Connect {wallet.name}
              </button>
            ))
          : null}

        {discovered && wallets.length === 0 && status === "choosing" ? (
          <p className="font-astra text-center text-[13px] text-[#0E140E]/80">
            No Solana wallet found. Install one, such as{" "}
            <a
              href="https://phantom.com/download"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              Phantom
            </a>
            , then reload this window.
          </p>
        ) : null}
      </div>
    </div>
  );
}
