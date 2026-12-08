import { toast } from "@/hooks/use-toast";
import { copyToClipboard, shareOrCopy } from "./clipboard";

/** Shares the current page (or copies its link) and shows a toast with the outcome. */
export async function sharePage(data: { title?: string; text?: string; url?: string } = {}) {
  const url = data.url ?? window.location.href;
  const result = await shareOrCopy({ title: data.title, text: data.text, url });

  if (result === "copied") {
    toast({ title: "Link copied", description: "The page link is on your clipboard." });
  } else if (result === "failed") {
    toast({
      title: "Couldn't copy the link",
      description: url,
      variant: "destructive",
    });
  }
  // "shared" and "cancelled": the native sheet was the feedback.
}

/** Copies text and shows a toast with the outcome. */
export async function copyWithToast(text: string, label = "Text") {
  const ok = await copyToClipboard(text);
  toast(
    ok
      ? { title: `${label} copied` }
      : { title: `Couldn't copy ${label.toLowerCase()}`, description: text, variant: "destructive" }
  );
  return ok;
}
