import React, { useRef } from "react";
import Dropdown from "@/components/atoms/Dropdown";
import { RibbonParts } from "@/components/ui/gift-cta";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { tieRibbon } from "@/lib/celebrate";
import { SUBJECTS } from "./data";
import { useEnquiry, type Enquiry } from "./useEnquiry";

/** The classic form: every field at once. */
export default function EnquiryForm() {
  const { data, set, send, loading } = useEnquiry();
  const submitRef = useRef<HTMLButtonElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    set(e.target.name as keyof Enquiry, e.target.value);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await send(submitRef.current)) tieRibbon(submitRef.current);
  };

  return (
    <div className="h-full rounded-[2rem] border border-gray-200 bg-white p-6 shadow-2xl md:p-8">
      <h3 className="mb-6 text-lg font-semibold">Send Us A Message</h3>
            <form className="space-y-5" onSubmit={handleSubmit}>
              {/* Full name + Email */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Full Name *</label>
                  <Input
                    type="text"
                    name="full_name"
                    value={data.full_name}
                    onChange={handleChange}
                    required
                    placeholder="Your full name" size="lg" className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Email Address *</label>
                  <Input
                    type="email"
                    name="email"
                    value={data.email}
                    onChange={handleChange}
                    required
                    placeholder="your.email@company.com" size="lg" className="mt-1"
                  />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="text-sm font-medium">Phone Number *</label>
                <Input
                  type="tel"
                  name="phone_number"
                  value={data.phone_number}
                  onChange={handleChange}
                  required
                  placeholder="e.g. 98765 43210" size="lg" className="mt-1"
                />
              </div>

              {/* Subject */}
              <div>
                <label className="text-sm font-medium">Subject *</label>
                <Dropdown
                  name="subject"
                  value={data.subject}
                  onChange={(value) => set("subject", value)}
                  options={SUBJECTS}
                  placeholder="Select one.."
                  required
                  className="mt-1"
                  triggerClassName="rounded-lg"
                />
              </div>

              {/* Message */}
              <div>
                <label className="text-sm font-medium">Message *</label>
                <Textarea
                  name="message"
                  value={data.message}
                  onChange={handleChange}
                  required
                  placeholder="Please provide details about your corporate gifting needs, including quantity, budget, and timeline..." size="lg" className="mt-1 resize-none"
                  rows={5}
                  maxLength={1000}
                />
                <p className="text-xs text-gray-400 mt-1">{data.message.length}/1000 characters</p>
              </div>

              {/* Button */}
              <button
                ref={submitRef}
                type="submit"
                disabled={loading}
                className="gift-ribbon w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white py-3 rounded-lg font-semibold transition-all hover:shadow-lg active:scale-[0.98]"
              >
                {loading ? "Sending..." : "Send Message"}
                <RibbonParts />
              </button>
            </form>
    </div>
  );
}
