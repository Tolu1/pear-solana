import { useMutation } from "@tanstack/react-query";
import {
  choosePayToken,
  confirmPayToken,
  dismissPayToken,
} from "@/core/wallet/choose-pay-token";

export function useChoosePayToken() {
  return useMutation({ mutationFn: choosePayToken, throwOnError: true });
}

export function useConfirmPayToken() {
  return useMutation({ mutationFn: confirmPayToken, throwOnError: true });
}

export function useDismissPayToken() {
  return useMutation({ mutationFn: dismissPayToken, throwOnError: true });
}
