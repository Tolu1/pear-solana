import { cn } from "@/lib/utils";

export function SolanaMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-[9px] shrink-0 rounded-[2px] bg-gradient-to-br from-[#9945FF] to-[#14F195]",
        className,
      )}
    />
  );
}

export function NetworkBadge() {
  return (
    <span className="inline-flex h-[19px] items-center gap-1.5 rounded-[14px] border border-[#0E140E] bg-[#FFED9B] px-2 font-mono text-[11px] font-bold tracking-[-0.08em] text-[#0E140E]">
      <SolanaMark />
      SOLANA
    </span>
  );
}
