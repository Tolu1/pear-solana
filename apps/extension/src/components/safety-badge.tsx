import type { SafetyReason, SafetyVerdict } from "@/interfaces/wallet-token";
import { cn } from "@/lib/utils";

const BLOCKED_LABELS: Record<SafetyReason, string> = {
  no_market_data: "NO PRICE",
  honeypot: "HONEYPOT",
  freeze_authority: "FREEZABLE",
  low_liquidity: "LOW LIQUIDITY",
  top_holders: "RISKY",
  mint_authority: "RISKY",
  low_score: "RISKY",
};

const STYLES = {
  passed: "border-[#1B5E20]/45 bg-[#1B5E20]/12 text-[#1B5E20]",
  warning: "border-[#7D4016]/45 bg-[#FFED9B] text-[#7D4016]",
  blocked: "border-[#B3261E]/45 bg-[#B3261E]/12 text-[#B3261E]",
};

interface SafetyBadgeProps {
  verdict: SafetyVerdict;
  reasons: SafetyReason[];
  /** CoinGecko has verified the token. */
  verified?: boolean;
  className?: string;
}

export function SafetyBadge({
  verdict,
  reasons,
  verified,
  className,
}: SafetyBadgeProps) {
  // A badge only appears when there is something to say.
  if (verdict === "trusted") return null;
  if (verdict === "passed" && !verified) return null;
  const label =
    verdict === "passed"
      ? "VERIFIED"
      : verdict === "warning"
        ? "RISKY"
        : BLOCKED_LABELS[reasons[0] ?? "no_market_data"];

  return (
    <span
      className={cn(
        "inline-flex h-4 items-center rounded-[10px] border px-1.5 font-mono text-[9.5px] font-bold tracking-[-0.04em]",
        STYLES[verdict],
        className,
      )}
    >
      {label}
    </span>
  );
}

export function CoinGeckoCredit({ children }: { children: string }) {
  return (
    <p className="text-right text-[10px] tracking-[-0.04em] text-[#0E140E]/50">
      {children}{" "}
      <a
        href="https://www.coingecko.com"
        target="_blank"
        rel="noreferrer"
        className="font-bold text-[#0E140E]/70 hover:underline"
      >
        CoinGecko
      </a>
    </p>
  );
}
