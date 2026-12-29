import React, { useEffect, useRef, useState } from "react";
import { SendHorizontal } from "lucide-react";
import BiggyMascot from "@/components/Floating/BiggyMascot";
import { SUBJECTS } from "./data";
import { useEnquiry, type Enquiry } from "./useEnquiry";

const STEPS: { name: keyof Enquiry; ask: (d: Enquiry) => string; type?: string; placeholder?: string }[] = [
  { name: "full_name", ask: () => "Hi! I'm BIGGY. What's your name?", placeholder: "Your full name" },
  { name: "email", ask: (d) => `Lovely to meet you, ${d.full_name.split(" ")[0]}! Which email should we reply to?`, type: "email", placeholder: "your.email@company.com" },
  { name: "phone_number", ask: () => "And a phone number, in case it's quicker to call?", type: "tel", placeholder: "e.g. 98765 43210" },
  { name: "subject", ask: () => "What can we help you with?" },
  { name: "message", ask: () => "Tell me a little more: quantity, budget and timeline help a lot.", placeholder: "Your message" },
];

/** The same enquiry, asked one question at a time by BIGGY. */
export default function EnquiryChat() {
  const { data, set, send, loading } = useEnquiry();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const current = STEPS[step];

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
    // focus only once the visitor has started, so the page never jumps on load
    if (step > 0) field.current?.focus({ preventScroll: true });
  }, [step, sent]);

  const answer = (value: string) => {
    if (!current || !value.trim()) return;
    set(current.name, value.trim());
    setDraft("");
    setStep(step + 1);
  };
  const edit = (i: number) => {
    setDraft(data[STEPS[i].name]);
    setStep(i);
  };
  const submit = async () => {
    if (await send(button.current)) {
      setSent(true);
      setStep(0);
    }
  };

  const bot = (text: string, key?: React.Key) => (
    <div key={key} className="biggy-line flex items-end gap-2">
      <BiggyMascot size={34} still />
      <p className="max-w-[80%] rounded-2xl rounded-bl-sm bg-gray-100 px-4 py-2.5 text-gray-900">{text}</p>
    </div>
  );

  return (
        <div className="flex h-full flex-col overflow-hidden rounded-[2rem] border border-gray-200 bg-white shadow-2xl">
          <div className="flex items-center gap-3 bg-brand-600 px-5 py-4 text-white">
            <span className="rounded-full bg-[#fff] p-1"><BiggyMascot size={34} /></span>
            <p className="font-semibold">BIGGY<span className="block text-xs font-normal text-white/80">Send Us A Message</span></p>
            <div className="ml-auto flex gap-1" aria-label={`Question ${Math.min(step + 1, STEPS.length)} of ${STEPS.length}`}>
              {STEPS.map((s, i) => <span key={s.name} className={`h-1.5 w-5 rounded-full ${i < step ? "bg-[#fff]" : "bg-white/30"}`} />)}
            </div>
          </div>

          <div ref={log} className="flex-1 space-y-3 overflow-y-auto p-5" aria-live="polite">
            {sent && bot("Your message is wrapped and on its way. We'll get back to you shortly!")}
            {STEPS.slice(0, step + 1).map((s, i) => (
              <React.Fragment key={s.name}>
                {bot(s.ask(data))}
                {i < step && (
                  <div className="biggy-line flex justify-end">
                    <button type="button" onClick={() => edit(i)} title="Edit this answer" className="max-w-[80%] break-words rounded-2xl rounded-br-sm bg-brand-600 px-4 py-2.5 text-left text-white">
                      {data[s.name]}
                    </button>
                  </div>
                )}
              </React.Fragment>
            ))}
            {!current && bot("That's everything. Tap an answer to change it, or send it to us.")}
          </div>

          <div className="border-t border-gray-200 p-4">
            {!current ? (
              <button ref={button} type="button" onClick={submit} disabled={loading} className="w-full rounded-full bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
                {loading ? "Sending..." : "Send Message"}
              </button>
            ) : current.name === "subject" ? (
              <div className="flex flex-wrap justify-center gap-2">
                {SUBJECTS.map((s) => (
                  <button key={s} type="button" onClick={() => answer(s)} className="rounded-full border-2 border-brand-600 px-4 py-2 text-sm font-semibold text-brand-600 transition-colors hover:bg-brand-600 hover:text-white">
                    {s}
                  </button>
                ))}
              </div>
            ) : (
              // a form, so the browser checks the email and Enter sends
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setSent(false); answer(draft); }}>
                <input
                  ref={field}
                  type={current.type ?? "text"}
                  required
                  maxLength={current.name === "message" ? 1000 : 200}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={current.placeholder}
                  aria-label={current.placeholder}
                  className="min-w-0 flex-1 rounded-full border border-gray-300 bg-white px-5 py-3 text-gray-900 outline-none focus:border-brand-600"
                />
                <button type="submit" aria-label="Send answer" className="rounded-full bg-brand-600 p-3.5 text-white hover:bg-brand-700">
                  <SendHorizontal className="h-5 w-5" aria-hidden="true" />
                </button>
              </form>
            )}
          </div>
        </div>
  );
}
