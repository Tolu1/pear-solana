import { useState } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useWalletTokens } from "@/hooks/use-wallet-tokens";
import { useChoosePayToken } from "@/hooks/use-choose-pay-token";
import { TokenIcon } from "@/components/token-icon";
import { NetworkBadge } from "@/components/network-badge";
import { CoinGeckoCredit, SafetyBadge } from "@/components/safety-badge";
import type { WalletToken } from "@/interfaces/wallet-token";
import { cn, formatCompactAmount, formatUsd } from "@/lib/utils";

interface PayWithDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PayWithDrawer({ open, onOpenChange }: PayWithDrawerProps) {
  const { tokens, payToken } = useWalletTokens();
  const { mutate: choose } = useChoosePayToken();
  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();
  const shown = tokens.filter(
    (token) =>
      !query ||
      token.symbol.toLowerCase().includes(query) ||
      token.name.toLowerCase().includes(query),
  );
  const usable = shown.filter((token) => token.verdict !== "blocked");
  const blocked = shown.filter((token) => token.verdict === "blocked");

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="font-astra rounded-t-[20px] border-t border-[#0E140E] bg-[#FCF6E6] [&>[data-slot=drawer-handle]]:mt-3 [&>[data-slot=drawer-handle]]:h-1 [&>[data-slot=drawer-handle]]:w-10 [&>[data-slot=drawer-handle]]:bg-[#0E140E]/25">
        <div className="flex max-h-[75vh] flex-col overflow-y-auto px-4 pt-3 pb-5">
          <div className="mb-2.5 flex items-center justify-between">
            <DrawerTitle className="text-[18px] font-bold tracking-[-0.06em] text-[#0E140E]">
              Pay with
            </DrawerTitle>
            <NetworkBadge />
          </div>
          <DrawerDescription className="sr-only">
            Choose the token Pear pays with
          </DrawerDescription>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your tokens"
            className="mb-3 h-[34px] shrink-0 rounded-[8px] border-[1.5px] border-[#0E140E]/10 bg-[#0E140E]/5 px-2.5 text-[13px] font-semibold tracking-[-0.04em] text-[#0E140E] placeholder:text-[#0E140E]/40 focus-visible:outline-none"
          />

          <SectionLabel left="Your tokens" right="Value" />
          {usable.length > 0 ? (
            <TokenList>
              {usable.map((token) => (
                <TokenRow
                  key={token.mint}
                  token={token}
                  selected={token.mint === payToken?.mint}
                  onClick={() => {
                    choose(token.mint);
                    onOpenChange(false);
                  }}
                />
              ))}
            </TokenList>
          ) : (
            <p className="mb-2.5 rounded-[16px] bg-white/72 p-4 text-center text-[12px] tracking-[-0.04em] text-[#0E140E]/60">
              {query
                ? "No tokens match your search."
                : "No tokens Pear can pay with. Add SOL or USDC to your wallet."}
            </p>
          )}

          {blocked.length > 0 && (
            <>
              <SectionLabel left={`Can't be used (${blocked.length})`} />
              <TokenList>
                {blocked.map((token) => (
                  <TokenRow key={token.mint} token={token} disabled />
                ))}
              </TokenList>
            </>
          )}

          <CoinGeckoCredit>Prices and token checks by</CoinGeckoCredit>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function SectionLabel({ left, right }: { left: string; right?: string }) {
  return (
    <div className="flex justify-between px-0.5 pb-1.5 text-[10px] leading-[11px] font-bold tracking-[-0.02em] text-[#0E140E]/45 uppercase">
      <span>{left}</span>
      {right && <span>{right}</span>}
    </div>
  );
}

function TokenList({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex flex-col rounded-[16px] bg-white/72 p-1 shadow-[0_1px_1.5px_0_rgba(0,0,0,0.04)] [&>*+*]:border-t [&>*+*]:border-[#D6D58B]/50">
      {children}
    </div>
  );
}

interface TokenRowProps {
  token: WalletToken;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

function TokenRow({ token, selected, disabled, onClick }: TokenRowProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex w-full cursor-pointer items-center gap-2.5 p-2 text-left text-[#0E140E] disabled:cursor-default",
        selected &&
          "rounded-[12px] !border-transparent bg-[#FFF8D6] shadow-sm [&+*]:!border-transparent",
        disabled && "opacity-55",
      )}
    >
      <TokenIcon
        symbol={token.symbol}
        imageUrl={token.imageUrl}
        className="size-[30px]"
      />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-[14px] font-bold tracking-[-0.05em]">
          <span className="truncate">{token.symbol}</span>
          <SafetyBadge
            verdict={token.verdict}
            reasons={token.reasons}
            verified={token.facts?.verified}
          />
        </div>
        <div className="font-mono text-[11px] tracking-[-0.04em] text-[#0E140E]/55">
          {formatCompactAmount(token.amount)}
        </div>
      </div>
      <div className="ml-auto font-mono text-[13px] font-semibold tracking-[-0.05em]">
        {disabled ? "—" : formatUsd(token.valueUsd)}
      </div>
    </button>
  );
}
