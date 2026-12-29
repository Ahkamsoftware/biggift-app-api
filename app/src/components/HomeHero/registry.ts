/* eslint-disable @typescript-eslint/no-explicit-any -- hero content is a nested document whose shape follows the field list */
/** Every hero the admin can choose, and what can be edited in each. */
import type React from "react";
import { AskBiggyHero } from "./AskBiggyHero";
import { BigTypeHero } from "./BigTypeHero";
import { CurrentHero } from "./CurrentHero";
import { GiftBoxHero } from "./GiftBoxHero";
import { MilestoneHero } from "./MilestoneHero";
import { PressHero } from "./PressHero";
import { SpotlightHero } from "./SpotlightHero";
import { UnwrapHero } from "./UnwrapHero";
import type { VersionId } from "./types";

export type Field =
  | { type: "text"; key: string; label: string; max: number; long?: boolean }
  | { type: "link"; key: string; label: string }
  | { type: "image"; key: string; label: string; hint: string }
  | { type: "color"; key: string; label: string }
  | { type: "strings"; key: string; label: string; max: number; minItems: number; maxItems: number }
  | { type: "list"; key: string; label: string; itemName: string; minItems: number; maxItems: number; fields: Field[] };

export interface VersionMeta {
  id: VersionId;
  /** The number it was reviewed under; V4 is the seasonal carousel. */
  number: number;
  label: string;
  summary: string;
  Component: React.ComponentType<{ content?: any }>;
  fields: Field[];
}

const text = (key: string, label: string, max: number, long = false): Field => ({ type: "text", key, label, max, long });
const link = (key: string, label: string): Field => ({ type: "link", key, label });
const image = (key: string, label: string, hint: string): Field => ({ type: "image", key, label, hint });
const list = (key: string, label: string, itemName: string, minItems: number, maxItems: number, fields: Field[]): Field => ({ type: "list", key, label, itemName, minItems, maxItems, fields });
const button = (prefix: string, label: string, max = 28): Field[] => [text(`${prefix}Label`, `${label} text`, max), link(`${prefix}Link`, `${label} link`)];
const headline = (max: number, highlightMax = max): Field[] => [text("title", "Headline", max), text("highlight", "Headline (red part)", highlightMax)];

const SQUARE = "Square, at least 600 × 600";
const TALL = "Portrait 3:4, at least 600 × 800";
const PHOTO = "At least 1200 × 1200";

export const VERSIONS: VersionMeta[] = [
  {
    id: "current", number: 1, label: "Classic", summary: "Headline, buttons and figures beside one large picture.", Component: CurrentHero,
    fields: [
      text("badge", "Small badge", 40), ...headline(30), text("description", "Paragraph", 220, true),
      ...button("primary", "Main button"), ...button("secondary", "Second button"),
      image("image", "Main picture", PHOTO), text("imageAlt", "Picture description (for screen readers)", 120),
      text("deliveryValue", "Delivery tag: big text", 8), text("deliveryLabel", "Delivery tag: small text", 20),
      text("orderTitle", "Order card: title", 24), text("orderText", "Order card: line", 24),
      text("ratingValue", "Rating card: score", 8), text("ratingLabel", "Rating card: word", 16), text("ratingText", "Rating card: line", 24),
      list("stats", "Figures", "Figure", 3, 3, [text("value", "Number", 8), text("label", "Label", 24)]),
    ],
  },
  {
    id: "box", number: 2, label: "Build your box", summary: "Visitors pick gifts and watch their box fill up.", Component: GiftBoxHero,
    fields: [
      text("eyebrow", "Small heading", 48), ...headline(24), text("description", "Paragraph", 160, true),
      list("items", "Gifts to pick from", "Gift", 3, 6, [text("label", "Name", 24), image("image", "Photo", SQUARE)]),
      text("placeholder", "Name box hint", 30), text("primaryLabel", "WhatsApp button text", 30), ...button("secondary", "Second button"),
    ],
  },
  {
    id: "unwrap", number: 3, label: "Unwrap", summary: "Scrolling unties the ribbon and opens the wrapping.", Component: UnwrapHero,
    fields: [
      text("coverText", "Line on the wrapping", 36), text("unwrapLabel", "Unwrap button", 24),
      text("eyebrow", "Small heading", 48), ...headline(28), text("description", "Paragraph", 160, true),
      ...button("primary", "Main button"), ...button("secondary", "Second button"),
      image("image", "Picture inside the wrapping", PHOTO), text("imageAlt", "Picture description (for screen readers)", 120),
    ],
  },
  {
    id: "press", number: 5, label: "Branding press", summary: "A belt of products that come out branded.", Component: PressHero,
    fields: [
      text("eyebrow", "Small heading", 48), ...headline(28), text("description", "Paragraph", 120, true),
      text("placeholder", "Name box hint", 30), ...button("primary", "Button"),
      text("stampText", "Text on the press", 10), text("badgeText", "Label before a name is typed", 18),
      list("items", "Products on the belt", "Product", 4, 10, [image("image", "Photo", SQUARE)]),
    ],
  },
  {
    id: "biggy", number: 6, label: "Ask BIGGY", summary: "The mascot asks three questions and suggests a set.", Component: AskBiggyHero,
    fields: [
      ...headline(32, 20), text("description", "Paragraph", 100, true), text("linkLabel", "Link text", 32), link("link", "Link"),
      text("greeting", "First question", 80),
      list("sets", "Answers to the first question, and the set each one gets", "Answer", 2, 4, [
        text("audience", "Answer", 24), text("intro", "Line above the set", 80),
        list("items", "Gifts in this set", "Gift", 1, 3, [text("label", "Name", 24), image("image", "Photo", SQUARE)]),
      ]),
      list("followups", "Second and third questions", "Question", 2, 2, [
        text("ask", "Question", 80), { type: "strings", key: "options", label: "Answers", max: 24, minItems: 2, maxItems: 4 },
      ]),
      text("quoteLabel", "WhatsApp button text", 30), text("restartLabel", "Start-again text", 20),
    ],
  },
  {
    id: "type", number: 7, label: "Big type", summary: "A giant word filled with photographs.", Component: BigTypeHero,
    fields: [
      text("kicker", "Line above the word", 24), text("word1", "Big word, first half", 8), text("word2", "Big word, second half", 8),
      text("madeFor", "Line before the choices", 24),
      list("scenes", "Choices and their photos", "Choice", 2, 5, [text("word", "Word", 16), image("image", "Photo inside the letters", "Wide and colourful, at least 1600 × 900")]),
      ...button("primary", "Main button"), ...button("secondary", "Second button"),
    ],
  },
  {
    id: "milestones", number: 8, label: "Milestones", summary: "A timeline of gifts from Day 1 to Year 10.", Component: MilestoneHero,
    fields: [
      ...headline(28, 20),
      list("stops", "Timeline stops", "Stop", 2, 6, [
        text("when", "When", 8), text("title", "Title", 28), text("text", "Line", 80), text("names", "Gift names", 60),
        list("images", "Photos", "Photo", 1, 3, [image("image", "Photo", TALL)]),
      ]),
      ...button("primary", "Button"),
    ],
  },
  {
    id: "spotlight", number: 9, label: "Spotlight", summary: "A dark stage where the pointer finds the gifts.", Component: SpotlightHero,
    fields: [
      text("eyebrow", "Small heading", 48), text("title", "Headline, first line", 24), text("title2", "Headline, second line", 20), text("highlight", "Headline (red word)", 20),
      text("hint", "Line in the dark", 60), text("litText", "Line with lights on", 60),
      ...button("primary", "Button"), text("lightsOnLabel", "Lights-on button", 16), text("lightsOffLabel", "Lights-off button", 16),
      list("items", "Hidden gifts", "Gift", 3, 8, [image("image", "Photo", SQUARE)]),
    ],
  },
];

export const versionById = (id: string) => VERSIONS.find((v) => v.id === id);

/** Fields of one seasonal slide, by layout. */
export const SLIDE_FIELDS: Record<"composed" | "artwork", Field[]> = {
  composed: [
    text("tag", "Small heading", 32), text("title", "Headline", 60), text("text", "Line", 140, true),
    text("ctaLabel", "Button text", 32), link("link", "Button link"),
    { type: "color", key: "from", label: "Colour: left" }, { type: "color", key: "via", label: "Colour: right" }, { type: "color", key: "accent", label: "Accent" },
    list("photos", "Photos (the first is the large one)", "Photo", 0, 3, [image("image", "Photo", SQUARE)]),
  ],
  artwork: [
    image("desktopImage", "Desktop banner", "1920 × 900, keep the middle clear of the arrows"),
    image("mobileImage", "Phone banner (optional)", "1080 × 1600"),
    text("alt", "What the banner says (for screen readers)", 120), link("link", "Where a click goes"),
  ],
};
