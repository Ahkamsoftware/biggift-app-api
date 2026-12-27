import { Handshake, PartyPopper, Rocket, Trophy } from "lucide-react";
import type { HeaderTopic } from "./types";

export const BLOG_TOPICS: HeaderTopic[] = [
  { label: "Onboarding", query: "onboarding", icon: Rocket, blurb: "Welcome kits that make day one count", intent: "welcome new joiners." },
  { label: "Festive", query: "festive", icon: PartyPopper, blurb: "Seasonal gifting without the last-minute rush", intent: "celebrate the season." },
  { label: "Clients", query: "client", icon: Handshake, blurb: "Gestures that keep relationships warm", intent: "thank our clients." },
  { label: "Recognition", query: "reward", icon: Trophy, blurb: "Rewards your team will actually keep", intent: "recognise great work." },
];

export const BLOG_DESCRIPTION =
  "Insights, trends, and expert advice on corporate gifting, business relationships, and building stronger connections through thoughtful giving.";
