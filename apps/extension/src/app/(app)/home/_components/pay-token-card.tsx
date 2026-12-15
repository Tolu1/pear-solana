import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useWalletTokens } from "@/hooks/use-wallet-tokens";
import { TokenIcon } from "@/components/token-icon";
import { cn, formatCompactAmount, formatUsd } from "@/lib/utils";
import { PayWithDrawer } from "./pay-with-drawer";
import { TokenWarningDrawer } from "./token-warning-drawer";

function PayTokenCard() {
  const { payToken, isPending } = useWalletTokens();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        disabled={isPending}
        className="flex cursor-pointer flex-col items-center justify-center rounded-[16px] bg-[#FFF2B3] px-12 py-4 font-mono shadow-[0_1px_1.5px_0_rgba(0,0,0,0.04)]"
      >
        <div className="flex items-center gap-1">
          {payToken && (
            <TokenIcon symbol={payToken.symbol} imageUrl={payToken.imageUrl} />
          )}
          <h2 className="text-[24px] leading-[31px] font-semibold tracking-[-0.06em]">
            {isPending ? "…" : (payToken?.symbol ?? "No tokens")}
          </h2>
          <div className="flex size-[25px] items-center justify-center">
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <ChevronIcon className={cn(open && "rotate-180")} />
            )}
          </div>
        </div>
        <p className="text-[10px] leading-[13px] font-medium tracking-[-0.06em] whitespace-nowrap opacity-[0.68]">
          {isPending ? (
            "Checking your tokens…"
          ) : payToken ? (
            <>
              <span className="font-bold">
                {formatCompactAmount(payToken.amount)} {payToken.symbol}
              </span>{" "}
              ≈ {formatUsd(payToken.valueUsd)} • Tap to change
            </>
          ) : (
            "Nothing Pear can pay with • Tap to see why"
          )}
        </p>
      </button>
      <PayWithDrawer open={open} onOpenChange={setOpen} />
      <TokenWarningDrawer />
    </>
  );
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="25"
      height="25"
      viewBox="0 0 25 25"
      fill="none"
      className={cn("transition-transform", className)}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7.79289 9.79289C8.18342 9.40237 8.81658 9.40237 9.20711 9.79289L12.5 13.0858L15.7929 9.79289C16.1834 9.40237 16.8166 9.40237 17.2071 9.79289C17.5976 10.1834 17.5976 10.8166 17.2071 11.2071L13.2071 15.2071C13.0196 15.3946 12.7652 15.5 12.5 15.5C12.2348 15.5 11.9804 15.3946 11.7929 15.2071L7.79289 11.2071C7.40237 10.8166 7.40237 10.1834 7.79289 9.79289Z"
        fill="#0E140E"
      />
    </svg>
  );
}

export default PayTokenCard;
