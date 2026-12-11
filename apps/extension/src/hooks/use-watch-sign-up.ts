import { useEffect } from "react";
import { watchSignUp } from "@/core/wallet/watch-sign-up";

export function useWatchSignUp() {
  useEffect(() => watchSignUp(), []);
}
