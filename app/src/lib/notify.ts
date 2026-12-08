import { toast } from "@/hooks/use-toast";

/**
 * One way to tell the user something happened. Replaces window.alert and the
 * second toast library (sonner) so every message looks and behaves the same.
 */
const show = (variant: "default" | "destructive", message: string, title?: string) =>
  toast({ variant, title: title ?? message, description: title ? message : undefined });

export const notify = {
  success: (message: string, title?: string) => show("default", message, title),
  info: (message: string, title?: string) => show("default", message, title),
  error: (message: string, title?: string) => show("destructive", message, title),
};

export type ConfirmOptions = {
  title?: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  /** Visual preset: picks the icon shown above the title. */
  tone?: "default" | "danger" | "logout";
};

type ConfirmRequest = ConfirmOptions & { resolve: (ok: boolean) => void };
type Listener = (request: ConfirmRequest) => void;

let listener: Listener | null = null;

/** Registered by <ConfirmDialogHost />. */
export const setConfirmListener = (fn: Listener | null) => {
  listener = fn;
};

/**
 * Promise-based replacement for window.confirm, rendered with the app's
 * AlertDialog. Resolves false if the dialog host isn't mounted.
 */
export const confirmAction = (options: ConfirmOptions | string): Promise<boolean> => {
  const opts = typeof options === "string" ? { description: options } : options;
  return new Promise((resolve) => {
    if (!listener) {
      resolve(false);
      return;
    }
    listener({ ...opts, resolve });
  });
};
