import React, { useEffect, useState } from "react";
import { CheckCircle2, Download, PlusSquare, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AppKind,
  isIOS,
  isSafariDesktop,
  isStandalone,
  promptInstall,
  setAppManifest,
  usePwaInstall,
} from "@/lib/pwa";

interface InstallAppCardProps {
  /** customer opens the storefront; employee opens the employee dashboard. */
  kind: AppKind;
  className?: string;
}

/**
 * "Download the app" card for profile pages. On Chrome/Edge/Android it opens the
 * browser's install dialog, which adds the app to the home screen. Where the
 * browser has no install dialog (iPhone/iPad, Mac Safari, Firefox) it shows the
 * steps to add it by hand.
 */
const InstallAppCard: React.FC<InstallAppCardProps> = ({ kind, className = "" }) => {
  const { canPrompt, installed } = usePwaInstall();
  const [helpOpen, setHelpOpen] = useState(false);

  // Make sure the browser installs the right app for this page.
  useEffect(() => {
    setAppManifest(kind);
  }, [kind]);

  // Already running inside the installed app: nothing to offer.
  if (isStandalone()) return null;

  const handleInstall = async () => {
    if (canPrompt) {
      const outcome = await promptInstall();
      if (outcome !== null) return;
    }
    setHelpOpen(true);
  };

  const appName = kind === "employee" ? "BIGGIFT Store" : "BIGGIFT";
  const ios = isIOS();
  const macSafari = isSafariDesktop();

  return (
    <>
      <Card className={`p-5 shadow-sm border border-gray-100 ${className}`}>
        <div className="flex items-start gap-4">
          <img
            src="/icons/icon-192.png"
            alt=""
            className="w-12 h-12 rounded-xl border border-gray-100 flex-shrink-0"
          />
          <div className="flex-1 min-w-0 text-left">
            <h3 className="font-semibold text-gray-900">Get the {appName} app</h3>
            <p className="text-sm text-gray-500 mt-0.5">
              Add it to your home screen and open it like an app, in one tap.
            </p>
          </div>
        </div>

        {installed ? (
          <div className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-success-600">
            <CheckCircle2 className="w-4 h-4" />
            Installed on this device
          </div>
        ) : (
          <Button
            type="button"
            onClick={handleInstall}
            className="mt-4 w-full bg-brand-600 hover:bg-brand-700 text-white"
          >
            <Download className="w-4 h-4 mr-2" />
            Download App
          </Button>
        )}
      </Card>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add {appName} to your home screen</DialogTitle>
            <DialogDescription>
              {ios || macSafari
                ? "Safari doesn't install apps from a button, but it only takes two taps:"
                : "Your browser didn't offer an install dialog. You can add the app from its menu:"}
            </DialogDescription>
          </DialogHeader>

          {ios ? (
            <ol className="space-y-3 text-sm text-gray-700">
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-brand-50 text-brand-600 font-semibold flex items-center justify-center flex-shrink-0">1</span>
                <span>
                  Tap the <Share className="inline w-4 h-4 mx-0.5 -mt-0.5" /> <strong>Share</strong> button in the browser bar.
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-brand-50 text-brand-600 font-semibold flex items-center justify-center flex-shrink-0">2</span>
                <span>
                  Choose <PlusSquare className="inline w-4 h-4 mx-0.5 -mt-0.5" /> <strong>Add to Home Screen</strong>, then <strong>Add</strong>.
                </span>
              </li>
            </ol>
          ) : macSafari ? (
            <ol className="space-y-3 text-sm text-gray-700">
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-brand-50 text-brand-600 font-semibold flex items-center justify-center flex-shrink-0">1</span>
                <span>Open the <strong>File</strong> menu (or the <Share className="inline w-4 h-4 mx-0.5 -mt-0.5" /> Share button).</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-brand-50 text-brand-600 font-semibold flex items-center justify-center flex-shrink-0">2</span>
                <span>Choose <strong>Add to Dock</strong>, then <strong>Add</strong>.</span>
              </li>
            </ol>
          ) : (
            <ul className="space-y-2 text-sm text-gray-700 list-disc pl-5">
              <li><strong>Android (Chrome):</strong> menu ⋮ → <strong>Add to Home screen</strong> or <strong>Install app</strong>.</li>
              <li><strong>Computer (Chrome / Edge):</strong> the install icon at the right of the address bar, or menu → <strong>Install BIGGIFT</strong>.</li>
              <li><strong>Firefox:</strong> desktop Firefox can't install apps; on Android use menu → <strong>Add to Home screen</strong>.</li>
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default InstallAppCard;
