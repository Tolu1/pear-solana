import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { useWalletTokens } from "@/hooks/use-wallet-tokens";
import {
  useConfirmPayToken,
  useDismissPayToken,
} from "@/hooks/use-choose-pay-token";
import { TokenIcon } from "@/components/token-icon";
import { CoinGeckoCredit, SafetyBadge } from "@/components/safety-badge";
import type { SafetyReason, TokenFacts } from "@/interfaces/wallet-token";
import { cn, formatUsd } from "@/lib/utils";

/** Asks before Pear pays with a token CoinGecko flagged as risky. */
export function TokenWarningDrawer() {
  const { pendingToken: token } = useWalletTokens();
  const { mutate: confirm } = useConfirmPayToken();
  const { mutate: dismiss } = useDismissPayToken();

  return (
    <Drawer open={!!token} onOpenChange={(open) => !open && dismiss()}>
      <DrawerContent className="font-astra rounded-t-[20px] border-t border-[#0E140E] bg-[#FCF6E6] [&>[data-slot=drawer-handle]]:mt-3 [&>[data-slot=drawer-handle]]:h-1 [&>[data-slot=drawer-handle]]:w-10 [&>[data-slot=drawer-handle]]:bg-[#0E140E]/25">
        {token && (
          <div className="flex flex-col px-4 pt-3 pb-5">
            <div className="mb-3 flex items-center justify-between">
              <DrawerTitle className="flex items-center gap-2 text-[18px] font-bold tracking-[-0.06em] text-[#0E140E]">
                <TokenIcon
                  symbol={token.symbol}
                  imageUrl={token.imageUrl}
                  className="size-[30px]"
                />
                Pay with {token.symbol}?
              </DrawerTitle>
              <SafetyBadge
                verdict={token.verdict}
                reasons={token.reasons}
                verified={token.facts?.verified}
              />
            </div>
            <DrawerDescription className="sr-only">
              CoinGecko flagged this token as risky
            </DrawerDescription>

            <p className="px-0.5 pb-1.5 text-[10px] leading-[11px] font-bold tracking-[-0.02em] text-[#0E140E]/45 uppercase">
              What CoinGecko found
            </p>
            {token.facts && (
              <Facts facts={token.facts} reasons={token.reasons} />
            )}
            <div className="mb-3">
              <CoinGeckoCredit>Data by</CoinGeckoCredit>
            </div>

            <div className="flex flex-col gap-2">
              <Button size="lg" className="w-full" onClick={() => dismiss()}>
                Choose another token
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="w-full"
                onClick={() => confirm()}
              >
                Use {token.symbol} anyway
              </Button>
            </div>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}

function Facts({
  facts,
  reasons,
}: {
  facts: TokenFacts;
  reasons: SafetyReason[];
}) {
  const rows = [
    {
      label: "Top 10 wallets hold",
      value:
        facts.top10HoldersPct === null
          ? "Unknown"
          : `${facts.top10HoldersPct.toFixed(0)}%`,
      flagged: reasons.includes("top_holders"),
    },
    ...(facts.freezeAuthority
      ? [
          {
            label: "Creator can freeze tokens",
            value: "Yes",
            flagged: true,
          },
        ]
      : []),
    {
      label: "More can be minted",
      value:
        facts.mintAuthority === null
          ? "Unknown"
          : facts.mintAuthority
            ? "Yes"
            : "No",
      flagged: reasons.includes("mint_authority"),
    },
    {
      label: "Liquidity",
      value: formatUsd(facts.liquidityUsd),
      flagged: false,
    },
    {
      label: "Trust score",
      value:
        facts.gtScore === null
          ? "Unknown"
          : `${Math.round(facts.gtScore)} / 100`,
      flagged: reasons.includes("low_score"),
    },
  ];

  return (
    <div className="mb-2 rounded-[12px] bg-[#D6D58B]/30 px-2.5 py-1 [&>*+*]:border-t [&>*+*]:border-[#D6D58B]">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-center justify-between py-2 text-[12px] tracking-[-0.04em] text-[#0E140E]"
        >
          <span>{row.label}</span>
          <span
            className={cn(
              "font-mono font-bold",
              row.flagged &&
                "rounded-[10px] border border-[#7D4016]/45 bg-[#FFED9B] px-1.5 text-[11px] text-[#7D4016]",
            )}
          >
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
}
