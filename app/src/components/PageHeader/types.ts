import type { LucideIcon } from "lucide-react";

export interface HeaderTopic {
  label: string;
  /** What gets typed into the page search when the topic is picked. */
  query: string;
  icon: LucideIcon;
  /** One line shown on the topic card. */
  blurb: string;
  /** Finishes the sentence "Show me gifting ideas to …". */
  intent: string;
}

export interface HeaderStory {
  title: string;
  href: string;
  image?: string | null;
}

/** Page-specific copy and data; both header versions read the same shape. */
export interface PageHeaderProps {
  eyebrow: string;
  description: string;
  topics: HeaderTopic[];
  /** Real content to feature. When empty, the topics are featured instead. */
  stories?: HeaderStory[];
  searchPlaceholder: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  /** Enter, the search button or a topic: take the reader to the results. */
  onSearchSubmit: () => void;
}
