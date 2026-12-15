import { Button } from "@/components/ui/button";
import { useCheckForPaymentPage } from "@/hooks/use-check-for-payment-page";
import { useMakePayment } from "@/hooks/use-make-payment";
import { useDetectedPaymentStore } from "@/stores/detected-payment.store";
import { useQuoteStore } from "@/stores/quote.store";

function RefreshAndPayButtons() {
  const { mutate: checkForPaymentPage, isPending } = useCheckForPaymentPage();
  const { mutate: makePayment } = useMakePayment();
  const { payment } = useDetectedPaymentStore();
  const payWith = useQuoteStore((state) => state.payWith);
  const notEnough = payWith !== null && !payWith.enough;
  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outline"
        size="lg"
        className="w-full"
        onClick={() => checkForPaymentPage()}
        disabled={isPending}
      >
        Refresh
      </Button>
      <Button
        size="lg"
        className="w-full"
        onClick={() => makePayment()}
        disabled={!payment || isPending || notEnough}
      >
        {notEnough ? `Not enough ${payWith.symbol}` : "Pay"}
      </Button>
    </div>
  );
}

export default RefreshAndPayButtons;
