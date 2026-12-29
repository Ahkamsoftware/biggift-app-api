import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Copy, RotateCw } from "lucide-react";
import BiggyMascot from "@/components/Floating/BiggyMascot";
import { ERRORS, kindOf, lastFailure, type ErrorKind } from "@/lib/errors";
import { cn } from "@/lib/utils";

/** Automatic retries are counted across reloads so a page never loops for ever. */
const attemptsKey = (kind: ErrorKind) => `biggy-retry:${kind}:${window.location.pathname}`;
function readAttempts(kind: ErrorKind) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(attemptsKey(kind)) || "null");
    return saved && Date.now() - saved.at < 5 * 60_000 ? (saved.n as number) : 0;
  } catch {
    return Infinity; // storage blocked: don't retry automatically
  }
}

function useTyped(text: string) {
  const still = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const [length, setLength] = useState(still ? text.length : 0);
  useEffect(() => {
    if (still) return setLength(text.length);
    setLength(0);
    const timer = setInterval(() => setLength((n) => (n >= text.length ? (clearInterval(timer), n) : n + 1)), 24);
    return () => clearInterval(timer);
  }, [text, still]);
  return { typed: text.slice(0, length), rest: text.slice(length) };
}

interface BiggyStateProps {
  kind: ErrorKind;
  onRetry?: () => void;
  requestId?: string;
  /** Technical detail, included only in "Copy details". */
  detail?: string;
  back?: { to: string; label: string };
  /** A small version for one section of a page. */
  compact?: boolean;
  className?: string;
}

/** BIGGY explains what went wrong, what happens next, and retries when that can help. */
export function BiggyState({ kind, onRetry, requestId, detail, back = { to: "/", label: "Go to home page" }, compact, className }: BiggyStateProps) {
  const info = ERRORS[kind];
  const [reference] = useState(() => requestId ?? `web-${Math.random().toString(36).slice(2, 10)}`);
  const [copied, setCopied] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const { typed, rest } = useTyped(info.says);

  const retry = useRef(() => {});
  retry.current = onRetry ?? (() => window.location.reload());

  const [attempt] = useState(() => readAttempts(kind));
  const wait = compact ? undefined : info.retry[attempt];
  const [left, setLeft] = useState(wait);

  useEffect(() => {
    if (left === undefined || !online) return;
    if (left <= 0) {
      try {
        sessionStorage.setItem(attemptsKey(kind), JSON.stringify({ n: attempt + 1, at: Date.now() }));
      } catch { /* counted as blocked above */ }
      setLeft(undefined);
      retry.current();
      return;
    }
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, online, kind, attempt]);

  useEffect(() => {
    const up = () => {
      setOnline(true);
      if (kind === "offline") retry.current();
    };
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, [kind]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        [`Code: ${info.code}`, `Reference: ${reference}`, `Page: ${window.location.pathname}`, `Time: ${new Date().toISOString()}`, detail && `Detail: ${detail}`]
          .filter(Boolean).join("\n"),
      );
      setCopied(true);
    } catch { /* clipboard blocked: the reference stays on screen */ }
  };

  const status = !online
    ? "Waiting for your connection…"
    : left !== undefined
      ? `Trying again in ${left}s`
      : info.retry.length && !compact
        ? "I've stopped retrying. Tap “Try again” when you're ready."
        : null;

  if (compact) {
    return (
      <div role="alert" className={cn("mx-auto my-8 flex max-w-xl items-center gap-4 rounded-3xl border border-gray-200 bg-white p-5", className)}>
        <BiggyMascot mood="sad" size={56} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-gray-900">This section didn't load</p>
          <p className="text-sm text-gray-600">The rest of the page works. Code {info.code}</p>
        </div>
        <button type="button" onClick={() => retry.current()} className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          Reload
        </button>
      </div>
    );
  }

  return (
    <div role="alert" className={cn("flex min-h-[70vh] w-full items-center justify-center px-4 py-12", className)}>
      <div className="w-full max-w-lg text-center">
        {/* speech bubble */}
        <p className="biggy-bubble relative mx-auto w-fit max-w-sm rounded-3xl border border-gray-200 bg-white px-5 py-3 text-base font-medium text-gray-900 shadow-lg" aria-label={info.says}>
          <span aria-hidden="true">{typed}<span className="invisible">{rest}</span></span>
        </p>

        <div className="relative mx-auto mt-6 h-44 w-44">
          <span aria-hidden="true" className="biggy-ping absolute inset-6 rounded-full border-2 border-brand-600/40" />
          <span aria-hidden="true" className="biggy-ping absolute inset-6 rounded-full border-2 border-brand-600/40 [animation-delay:1.2s]" />
          <div className="biggy-float relative flex h-full items-center justify-center">
            <BiggyMascot mood={kind === "update" ? "happy" : left !== undefined ? "thinking" : "sad"} size={150} />
          </div>
          <span aria-hidden="true" className="biggy-shadow absolute -bottom-1 left-1/2 h-2 w-24 -translate-x-1/2 rounded-full bg-black/10" />
        </div>

        <h1 className="mt-6 text-2xl font-bold text-gray-900 md:text-3xl">{info.title}</h1>
        <p className="mx-auto mt-2 max-w-md text-gray-600">{info.meaning}</p>

        {status && (
          <div className="mx-auto mt-5 max-w-xs" role="status">
            <p className="text-sm font-semibold text-gray-800">{status}</p>
            {left !== undefined && wait !== undefined && online && (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-200">
                <div className="h-full rounded-full bg-brand-600 transition-[width] duration-1000 ease-linear" style={{ width: `${((wait - left) / wait) * 100}%` }} />
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          {kind !== "missing" && kind !== "forbidden" && (
            <button type="button" onClick={() => retry.current()} className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-brand-700">
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              {kind === "crash" || kind === "update" ? "Reload page" : "Try again"}
            </button>
          )}
          <a href={back.to} className="rounded-full border border-gray-300 bg-white px-6 py-3 font-semibold text-gray-800 transition-colors hover:border-brand-600">
            {back.label}
          </a>
        </div>

        <details className="group mx-auto mt-8 max-w-md rounded-2xl border border-gray-200 bg-white text-left">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-gray-800">
            What does {info.code} mean?
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <dl className="space-y-3 border-t border-gray-200 px-4 py-4 text-sm">
            <div><dt className="font-semibold text-gray-900">What happened</dt><dd className="text-gray-600">{info.meaning}</dd></div>
            <div><dt className="font-semibold text-gray-900">What happens next</dt><dd className="text-gray-600">{info.whatNext}</dd></div>
            <div>
              <dt className="font-semibold text-gray-900">Your reference</dt>
              <dd className="flex flex-wrap items-center gap-2 text-gray-600">
                <code className="rounded bg-gray-100 px-2 py-1">{reference}</code>
                <button type="button" onClick={copy} className="inline-flex items-center gap-1 font-semibold text-brand-600">
                  {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                  {copied ? "Copied" : "Copy details"}
                </button>
              </dd>
              <dd className="mt-1 text-gray-500">Send this to our support team so they can trace what happened.</dd>
            </div>
          </dl>
        </details>
      </div>
    </div>
  );
}

/** For a page whose data did not load: works out why from the failed request. */
export function PageError({ match, message, ...rest }: Omit<BiggyStateProps, "kind" | "requestId" | "detail"> & {
  /** Part of the URL this page asks for, e.g. "/blog". */
  match: string;
  message?: string | null;
}) {
  const failure = lastFailure(match);
  return <BiggyState kind={kindOf(failure, message ?? "")} requestId={failure?.requestId} detail={message ?? undefined} {...rest} />;
}
