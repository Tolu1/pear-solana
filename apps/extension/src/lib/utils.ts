import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function isExtensionEnvironment() {
  return Boolean(window.chrome?.runtime?.id);
}

export function getCurrencySymbol(currencyCode: string) {
  return (
    new Intl.NumberFormat("en", { style: "currency", currency: currencyCode })
      .formatToParts(0)
      .find((p) => p.type === "currency")?.value ?? currencyCode
  );
}

export function formatTokenAmount(amount: string, maxDecimals = 4) {
  return Number(amount).toLocaleString("en", {
    maximumFractionDigits: maxDecimals,
  });
}

/** Short token amount: 9.4M, 6.1, 0.0042. */
export function formatCompactAmount(amount: string) {
  const value = Number(amount);
  if (value >= 100_000) {
    return value.toLocaleString("en", {
      notation: "compact",
      maximumFractionDigits: 2,
    });
  }
  return value.toLocaleString("en", {
    maximumSignificantDigits: value >= 1 ? 6 : 3,
  });
}

export function formatUsd(value: number | null) {
  if (value === null) return "—";
  return value.toLocaleString("en", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  });
}
