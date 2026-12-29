import React, { useState } from "react";
import { Clock, Mail, MapPin, MessageCircle, PenLine, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { CONTACT, INTRO } from "./data";
import EnquiryChat from "./EnquiryChat";
import EnquiryForm from "./EnquiryForm";

const TABS = [
  { id: "form", label: "Quick form", icon: PenLine },
  { id: "chat", label: "Chat with BIGGY", icon: MessageCircle },
] as const;

export default function GetInTouch() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("form");

  return (
    <section id="get-in-touch" className="w-full bg-gray-50 px-6 py-20 lg:px-20">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h2 className="text-4xl font-bold text-gray-900 md:text-5xl">Get In <span className="text-primary">Touch</span></h2>
          <p className="mt-4 text-lg text-gray-600">{INTRO}</p>
          <ul className="mt-8 space-y-5 text-sm text-gray-700">
            <li className="flex gap-4">
              <MapPin className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
              <div>
                <p className="font-semibold text-gray-900">{CONTACT.officeName}</p>
                {CONTACT.address.map((line) => <p key={line}>{line}</p>)}
                <p className="mt-1 flex gap-4 font-semibold text-brand-600">
                  <a href="#office-location">View on map</a>
                  <a href={CONTACT.streetView} target="_blank" rel="noopener noreferrer">Office View</a>
                </p>
              </div>
            </li>
            <li className="flex gap-4">
              <Phone className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
              <div>{CONTACT.phones.map((p) => <a key={p.tel} href={`tel:${p.tel}`} className="block hover:text-brand-600">{p.label}</a>)}</div>
            </li>
            <li className="flex gap-4">
              <Mail className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
              <div>{CONTACT.emails.map((e) => <a key={e} href={`mailto:${e}`} className="block hover:text-brand-600">{e}</a>)}</div>
            </li>
            <li className="flex gap-4">
              <Clock className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
              <div>{CONTACT.hours.map((h) => <p key={h}>{h}</p>)}</div>
            </li>
          </ul>
          <p className="mt-8 rounded-2xl border border-brand-600 bg-brand-50 p-4 text-sm text-gray-800">
            <strong className="text-brand-600">Urgent Orders?</strong> Call{" "}
            <a href={`tel:${CONTACT.urgentPhone.tel}`} className="font-bold">{CONTACT.urgentPhone.label}</a> or email{" "}
            <a href={`mailto:${CONTACT.urgentEmail}`} className="font-bold">{CONTACT.urgentEmail}</a>
          </p>
        </div>

        <div className="min-w-0">
          <div role="tablist" aria-label="How would you like to write to us?" className="mb-4 grid grid-cols-2 gap-1 rounded-full border border-gray-200 bg-white p-1">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                id={`enquiry-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={tab === id}
                aria-controls={`enquiry-panel-${id}`}
                onClick={() => setTab(id)}
                className={cn("flex items-center justify-center gap-2 rounded-full px-3 py-2.5 text-sm font-semibold transition-colors", tab === id ? "bg-brand-600 text-white" : "text-gray-600 hover:text-gray-900")}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          {/* both stay mounted and share one cell: switching keeps what was typed and the height */}
          <div className="grid">
            <div role="tabpanel" id="enquiry-panel-form" aria-labelledby="enquiry-tab-form" className={cn("min-w-0 [grid-area:1/1]", tab !== "form" && "invisible")}>
              <EnquiryForm />
            </div>
            <div role="tabpanel" id="enquiry-panel-chat" aria-labelledby="enquiry-tab-chat" className={cn("relative min-w-0 [grid-area:1/1]", tab !== "chat" && "invisible")}>
              <div className="absolute inset-0">
                <EnquiryChat />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
