import { useEffect, useRef, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setConfirmListener, type ConfirmOptions } from "@/lib/notify";
import { AlertTriangle, HelpCircle, LogOut } from "lucide-react";

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

/** Mount once near the app root; serves every confirmAction() call. */
export default function ConfirmDialogHost() {
  const [request, setRequest] = useState<Pending | null>(null);
  const current = useRef<Pending | null>(null);

  useEffect(() => {
    setConfirmListener((next) => {
      // A newer request replaces an unanswered one; the old one counts as cancelled.
      current.current?.resolve(false);
      current.current = next;
      setRequest(next);
    });
    return () => {
      setConfirmListener(null);
      current.current?.resolve(false);
      current.current = null;
    };
  }, []);

  const finish = (ok: boolean) => {
    current.current?.resolve(ok);
    current.current = null;
    setRequest(null);
  };

  const tone = request?.tone ?? (request?.destructive ? "danger" : "default");
  const Icon = tone === "logout" ? LogOut : tone === "danger" ? AlertTriangle : HelpCircle;

  return (
    <AlertDialog open={!!request} onOpenChange={(open) => !open && finish(false)}>
      <AlertDialogContent className="max-w-md gap-0 overflow-hidden p-0 sm:rounded-2xl">
        <AlertDialogHeader className="items-center px-6 pt-7 pb-5 text-center sm:items-start sm:text-left">
          <div className="flex w-full flex-col items-center gap-4 sm:flex-row sm:items-start">
            <span
              aria-hidden
              className={cn(
                "confirm-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-full ring-8",
                tone === "default"
                  ? "bg-gray-100 text-gray-600 ring-gray-50"
                  : "bg-brand-50 text-brand-600 ring-brand-50/50"
              )}
            >
              <Icon className="h-5 w-5" />
            </span>
            <div className="space-y-1.5">
              <AlertDialogTitle className="text-lg font-semibold text-gray-900">
                {request?.title ?? "Are you sure?"}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm leading-relaxed text-gray-500">
                {request?.description}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 border-t bg-gray-50/70 px-6 py-4 sm:gap-2">
          <AlertDialogCancel onClick={() => finish(false)} className="mt-0 rounded-xl">
            {request?.cancelLabel ?? "Cancel"}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => finish(true)}
            className={cn(
              "rounded-xl",
              request?.destructive && buttonVariants({ variant: "destructive" }),
              request?.destructive && "rounded-xl"
            )}
          >
            {request?.confirmLabel ?? "Confirm"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
