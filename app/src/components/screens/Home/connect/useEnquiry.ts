import { useState } from "react";
import axiosClient from "@/api/axiosClient";
import { useToast } from "@/hooks/use-toast";
import { apiErrorMessage } from "@/lib/apiError";
import { confettiFrom } from "@/lib/celebrate";

const EMPTY = { full_name: "", email: "", phone_number: "", subject: "", message: "" };
export type Enquiry = typeof EMPTY;

/** The enquiry form's state and submit, shared by the form and the chat. */
export function useEnquiry() {
  const { toast } = useToast();
  const [data, setData] = useState<Enquiry>(EMPTY);
  const [loading, setLoading] = useState(false);

  const set = (name: keyof Enquiry, value: string) => setData((d) => ({ ...d, [name]: value }));

  /** Returns true once the server has accepted the enquiry. */
  const send = async (button: HTMLElement | null) => {
    if (!data.subject) {
      toast({ title: "Pick a subject", description: "Choose what your message is about.", variant: "destructive" });
      return false;
    }
    setLoading(true);
    try {
      await axiosClient.post("/api/v1/public/enquiries", data);
      confettiFrom(button);
      toast({ title: "Message Sent!", description: "We've received your enquiry and will get back to you shortly." });
      setData(EMPTY);
      return true;
    } catch (error) {
      toast({ title: "Failed to send message", description: apiErrorMessage(error, "Please try again later."), variant: "destructive" });
      return false;
    } finally {
      setLoading(false);
    }
  };

  return { data, set, send, loading };
}
