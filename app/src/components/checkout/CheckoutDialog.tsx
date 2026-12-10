import { useEffect, useRef, useState, type FormEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Loader2, Lock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, type InputProps } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import type { AppDispatch, RootState } from "@/lib/store";
import { fetchBackendCart, syncCartAfterLogin } from "@/lib/features/cartSlice";
import { addressApi } from "@/api/addressApi";
import {
  checkoutApi,
  checkoutErrorMessage,
  completePayment,
  type ShippingAddressInput,
} from "@/api/checkoutApi";
import { getRole } from "@/lib/session";
import { formatINR } from "@/utils/currency";
import { celebrate, tieRibbon } from "@/lib/celebrate";

interface CheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after an order is created (paid or not), e.g. to close the cart. */
  onOrderPlaced?: () => void;
}

type FieldErrors = Partial<Record<keyof ShippingAddressInput, string>>;

const EMPTY: ShippingAddressInput = { line1: "", line2: "", city: "", state: "", pincode: "", phone: "" };

export function validateAddress(a: ShippingAddressInput): FieldErrors {
  const errors: FieldErrors = {};
  if (!a.line1.trim()) errors.line1 = "Enter the street address";
  else if (a.line1.length > 255) errors.line1 = "Keep this under 255 characters";
  if ((a.line2 || "").length > 255) errors.line2 = "Keep this under 255 characters";
  if (!a.city.trim()) errors.city = "Enter the city";
  if (!a.state.trim()) errors.state = "Enter the state";
  if (!/^[1-9][0-9]{5}$/.test(a.pincode.trim())) errors.pincode = "Enter a 6-digit PIN code";
  const digits = a.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  if (!/^[6-9]\d{9}$/.test(digits)) errors.phone = "Enter a 10-digit mobile number";
  return errors;
}

export function CheckoutDialog({ open, onOpenChange, onOrderPlaced }: CheckoutDialogProps) {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const items = useSelector((s: RootState) => s.cart.items);
  const backendTotals = useSelector((s: RootState) => s.cart.backendTotals);
  const normalUser = useSelector((s: RootState) => s.authentication.normalUser);

  const [address, setAddress] = useState<ShippingAddressInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const submitRef = useRef<HTMLButtonElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isWallet = getRole() === "employee";
  const localOnly = items.filter((i) => !i.id);
  const total =
    backendTotals?.total ??
    items.reduce((sum, i) => sum + (i.product.price + i.customizationFee) * i.quantity, 0);

  // Prefill from the default saved address, once per opening.
  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setErrors({});
    let cancelled = false;
    addressApi
      .getAddresses()
      .then((list) => {
        if (cancelled || !list.length) return;
        const a = list.find((x) => x.isDefault) ?? list[0];
        setAddress((cur) =>
          cur.line1 ? cur : { line1: a.address, line2: "", city: a.city, state: a.state, pincode: a.pincode, phone: a.phone }
        );
      })
      .catch(() => {
        /* no saved addresses: the user types one */
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const update = (field: keyof ShippingAddressInput) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setAddress((a) => ({ ...a, [field]: e.target.value }));
    if (errors[field]) setErrors((x) => ({ ...x, [field]: undefined }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const found = validateAddress(address);
    setErrors(found);
    if (Object.keys(found).length) return;

    tieRibbon(submitRef.current);
    setSubmitting(true);
    setFormError(null);
    try {
      // Items added before sign-in must be on the server cart before checkout.
      if (localOnly.length) {
        await dispatch(syncCartAfterLogin()).unwrap();
      }
      const init = await checkoutApi.start(
        { ...address, phone: address.phone.trim(), pincode: address.pincode.trim() },
        isWallet ? "WALLET" : "RAZORPAY"
      );

      // The server has turned the cart into an order; reflect that now.
      dispatch(fetchBackendCart());
      onOrderPlaced?.();
      onOpenChange(false);

      const result = await completePayment(init, {
        name: normalUser?.full_name,
        email: normalUser?.email_address,
        contact: address.phone,
      });

      if (result.status === "paid") {
        celebrate();
        toast({ title: "Order placed", description: `Order ${result.orderNumber} is confirmed.` });
      } else {
        toast({
          title: result.status === "pending" ? "Payment not completed" : "Payment failed",
          description: result.message,
          variant: "destructive",
        });
      }
      navigate("/orders");
    } catch (error) {
      setFormError(checkoutErrorMessage(error, "We couldn't start checkout. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const field = (
    name: keyof ShippingAddressInput,
    label: string,
    props: Omit<InputProps, "size" | "name" | "value" | "onChange"> = {}
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={`checkout-${name}`}>{label}</Label>
      <Input
        id={`checkout-${name}`}
        name={name}
        value={address[name] ?? ""}
        onChange={update(name)}
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? `checkout-${name}-error` : undefined}
        className={errors[name] ? "border-destructive" : undefined}
        disabled={submitting}
        {...props}
      />
      {errors[name] && (
        <p id={`checkout-${name}-error`} className="text-xs text-destructive">
          {errors[name]}
        </p>
      )}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(o) => !submitting && onOpenChange(o)}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Delivery address</DialogTitle>
          <DialogDescription>
            {isWallet
              ? "Your order will be paid with your gift wallet balance."
              : "You'll pay securely with Razorpay in the next step."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {field("line1", "Address line 1", { autoComplete: "address-line1", maxLength: 255 })}
          {field("line2", "Address line 2 (optional)", { autoComplete: "address-line2", maxLength: 255 })}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field("city", "City", { autoComplete: "address-level2", maxLength: 100 })}
            {field("state", "State", { autoComplete: "address-level1", maxLength: 100 })}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field("pincode", "PIN code", { inputMode: "numeric", autoComplete: "postal-code", maxLength: 6 })}
            {field("phone", "Mobile number", { type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 16 })}
          </div>

          {formError && (
            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {formError}
            </p>
          )}

          <DialogFooter className="gap-2 sm:gap-0 items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Total <span className="font-semibold text-foreground">{formatINR(total)}</span>
            </p>
            <Button
              ref={submitRef}
              type="submit"
              gift="ribbon"
              giftOnClick={false}
              disabled={submitting || items.length === 0}
              className="w-full sm:w-auto"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> Placing order…
                </>
              ) : (
                <>
                  <Lock className="mr-2 h-4 w-4" aria-hidden="true" />
                  {isWallet ? "Place order" : `Pay ${formatINR(total)}`}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
