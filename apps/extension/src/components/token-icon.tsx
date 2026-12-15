import { useState } from "react";
import { cn } from "@/lib/utils";

interface TokenIconProps {
  symbol: string;
  imageUrl: string | null;
  className?: string;
}

export function TokenIcon({ symbol, imageUrl, className }: TokenIconProps) {
  const [failed, setFailed] = useState(false);
  const base = cn(
    "size-6 shrink-0 rounded-full border border-[#0E140E] object-cover",
    className,
  );

  if (imageUrl && !failed) {
    return (
      <img
        src={imageUrl}
        alt=""
        className={cn(base, "bg-white")}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        base,
        "flex items-center justify-center bg-[#FFED9B] font-mono text-[10px] font-bold",
      )}
    >
      {symbol.slice(0, 1)}
    </span>
  );
}
