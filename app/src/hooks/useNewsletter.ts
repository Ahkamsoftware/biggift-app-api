import { useState } from "react";
import axiosClient from "@/api/axiosClient";
import { apiErrorMessage } from "@/lib/apiError";
import { notify } from "@/lib/notify";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Newsletter sign-up wired to POST /api/v1/public/newsletter/subscribe. */
export const useNewsletter = (source: string) => {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      notify.error("Please enter a valid email address.");
      return;
    }
    setSubmitting(true);
    try {
      await axiosClient.post("/api/v1/public/newsletter/subscribe", { email: value, source });
      setDone(true);
      setEmail("");
      notify.success("You're subscribed. Watch your inbox for gifting ideas and offers.", "Thanks for subscribing!");
    } catch (err) {
      notify.error(apiErrorMessage(err, "Couldn't subscribe right now. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return { email, setEmail, submitting, done, submit };
};
