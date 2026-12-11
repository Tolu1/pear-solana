"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, Loader2 } from "lucide-react";
import Logo from "@/components/logo";
import {
  connectSolanaWallet,
  watchSolanaWallets,
  type StandardWallet,
} from "@/lib/solana/wallet-standard";

type Status = "choosing" | "connecting" | "cancelled" | "failed" | "done";

// How long to wait for wallets to announce themselves before saying none
// are installed.
const WALLET_DISCOVERY_MS = 800;

// A locked wallet may not pop up on its own; after this long, tell the user
// where to find it.
const SLOW_WALLET_MS = 4000;

// Wallets Pear has been tested with end to end, listed first.
const RECOMMENDED_WALLETS = ["Phantom"];

function byRecommended(a: StandardWallet, b: StandardWallet) {
  const rank = (wallet: StandardWallet) =>
    RECOMMENDED_WALLETS.includes(wallet.name) ? 0 : 1;
  return rank(a) - rank(b);
}

export default function ConnectPage() {
  const [wallets, setWallets] = useState<StandardWallet[]>([]);
  const [discovered, setDiscovered] = useState(false);
  const [status, setStatus] = useState<Status>("choosing");
  const [chosen, setChosen] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const attempt = useRef(0);

  useEffect(() => {
    const stop = watchSolanaWallets(setWallets);
    const timer = setTimeout(() => setDiscovered(true), WALLET_DISCOVERY_MS);
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (status !== "connecting") return;
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), SLOW_WALLET_MS);
    return () => clearTimeout(timer);
  }, [status, chosen]);

  async function connect(wallet: StandardWallet) {
    // A wallet that never answers shouldn't trap the user, so another wallet
    // can be chosen meanwhile and the earlier answer is then ignored.
    const thisAttempt = ++attempt.current;
    setChosen(wallet.name);
    setStatus("connecting");
    const result = await connectSolanaWallet(wallet);
    if (thisAttempt !== attempt.current) return;
    if (result.status !== "connected") {
      setStatus(result.status === "rejected" ? "cancelled" : "failed");
      return;
    }
    const { address } = result;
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

  const done = status === "done";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#D6D58B] p-3 text-[#0E140E]">
      <div className="flex w-full max-w-[400px] flex-col gap-6 rounded-[24px] border border-black bg-[#FFFDF2] px-6 py-8">
        <div className="pointer-events-none">
          <Logo />
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="font-astra text-[28px] leading-[normal] font-bold tracking-[-0.06em]">
            {status === "done" ? "You're in" : "Sign up"}
          </h1>
          <p className="font-astra text-[15px] leading-[normal] text-[#0E140E]/70">
            {status === "done"
              ? "Taking you back to Pear…"
              : "with your Solana wallet to continue to Pear"}
          </p>
        </div>

        {status === "cancelled" ? (
          <p className="font-astra rounded-[12px] bg-red-50 px-3 py-2 text-[13px] text-red-900">
            You cancelled in your wallet. Choose a wallet to try again.
          </p>
        ) : status === "failed" ? (
          <p className="font-astra rounded-[12px] bg-red-50 px-3 py-2 text-[13px] text-red-900">
            {chosen} is waiting for you. Open it from your browser toolbar, or
            choose another wallet.
          </p>
        ) : null}

        <div className="flex flex-col overflow-hidden rounded-[16px] border border-black/15">
          {[...wallets].sort(byRecommended).map((wallet, index) => {
            const isChosen = chosen === wallet.name;
            const isConnecting = isChosen && status === "connecting";
            return (
              <button
                key={wallet.name}
                onClick={() => connect(wallet)}
                disabled={done}
                className={[
                  "font-astra flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors enabled:hover:bg-[#FFF2B3] disabled:cursor-default",
                  index > 0 ? "border-t border-black/10" : "",
                  done && !isChosen ? "opacity-40" : "",
                ].join(" ")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={wallet.icon}
                  alt=""
                  className="size-8 rounded-[8px]"
                />
                <span className="flex flex-1 flex-col">
                  <span className="text-[15px] font-bold">{wallet.name}</span>
                  <span className="text-[12px] text-[#0E140E]/60">
                    {isConnecting
                      ? slow
                        ? `Don't see ${wallet.name}? Open it from your browser toolbar to continue.`
                        : "Approve in your wallet…"
                      : isChosen && done
                        ? "Connected"
                        : RECOMMENDED_WALLETS.includes(wallet.name)
                          ? "Recommended"
                          : "Detected"}
                  </span>
                </span>
                {isConnecting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : isChosen && done ? (
                  <Check className="size-4" />
                ) : (
                  <ChevronRight className="size-4 opacity-50" />
                )}
              </button>
            );
          })}

          {wallets.length === 0 ? (
            <div className="font-astra flex items-center gap-3 px-4 py-4 text-[14px]">
              {discovered ? (
                <span>
                  No Solana wallet found. Install one, such as{" "}
                  <a
                    href="https://phantom.com/download"
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold underline"
                  >
                    Phantom
                  </a>
                  , then reload this window.
                </span>
              ) : (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span className="text-[#0E140E]/70">Looking for wallets…</span>
                </>
              )}
            </div>
          ) : null}
        </div>

        <p className="font-astra text-[12px] leading-[1.4] text-[#0E140E]/60">
          Pear will see your wallet address and balances. It can never move
          your money without your approval in your wallet.{" "}
          <a
            href="/privacy"
            target="_blank"
            className="underline"
          >
            Privacy
          </a>
        </p>
      </div>
    </div>
  );
}
