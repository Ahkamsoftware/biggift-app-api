/**
 * "A Journey of Giving": the BIGGIFT founder story, as data.
 *
 * Copy follows the approved creative brief. Keep the facts conservative: this
 * is a real story. Items the brief lists as "verify before publishing" are
 * deliberately left out of the page (see VERIFY below) until the client
 * confirms them. Scenes, the chapter nav and the full-text transcript all read
 * from this file, so the story only has to be edited here.
 */

export type VisualKey =
  | "new-city"
  | "first-table"
  | "first-order"
  | "garage"
  | "missing-s"
  | "many"
  | "new-name"
  | "visibility"
  | "difficult"
  | "process"
  | "we"
  | "beyond"
  | "reach"
  | "sunrise";

export interface Quote {
  text: string;
  /** Optional translation shown under the quote. */
  translation?: string;
  by: string;
}

export interface Chapter {
  id: string;
  /** Short label for the chapter nav. */
  nav: string;
  /** Era / date line. Approximate where the brief is approximate. */
  era: string;
  title: string;
  /** On-screen paragraphs (kept short). */
  body: string[];
  quote?: Quote;
  /** A few small, verified facts shown as chips. */
  facts?: string[];
  /** Longer detail for the full-story transcript only. */
  more?: string[];
  visual: VisualKey;
  /** Plain-language description of the illustration (for screen readers). */
  visualLabel: string;
}

export const intro = {
  kicker: "The BIGGIFT story",
  title: "A Journey of Giving",
  subtitle: "From a small table in Bangalore to a world of possibilities.",
  body: "Every business has a beginning. Ours began with a small table, a few products and a belief in the power of people.",
};

export const chapters: Chapter[] = [
  {
    id: "new-city",
    nav: "A new city",
    era: "2003–04",
    title: "A new city. A new chapter.",
    body: [
      "In 2003–04, Raj and Dinesh moved from Kolkata to Bangalore with a business mindset, a willingness to learn and the determination to build something of their own.",
      "They did not know the city well. They knew very few people. But they knew they had to begin somewhere.",
    ],
    more: [
      "Raj grew up in a business family in Kolkata. After marriage, she and Dinesh moved to Bangalore, exploring distribution for the stationery brand Eagle and hoping to build a network in South India.",
      "The city was unfamiliar, local contacts were few, and language was a real barrier in the early days.",
    ],
    visual: "new-city",
    visualLabel: "Illustration: a route line travels from Kolkata to Bangalore, which resolves into a simple street map.",
  },
  {
    id: "first-table",
    nav: "The first table",
    era: "Early 2000s",
    title: "It started with a table, not an office.",
    body: [
      "A small weekend space at Safina Plaza became their first window into the market. A few stationery products, a table and the intention to meet people.",
      "They were not building a gifting company yet. They were simply creating an opportunity to be seen.",
    ],
    facts: ["Found through the Yellow Pages", "Weekend tables, ₹1,000–1,500", "Safina Plaza, near Commercial Street"],
    more: [
      "Before online directories, they searched the printed Yellow Pages for contacts. Exhibition fabricators pointed them to Safina Plaza. The halls were too expensive, so they rented small table spaces on Saturdays and Sundays.",
      "On the table: L folders, display books, pen stands, pens, staplers and punches.",
    ],
    visual: "first-table",
    visualLabel: "Illustration: a directory opens, and its pages become a small exhibition table where a folder, a display book, a pen stand, a stapler and a punch appear one by one.",
  },
  {
    id: "first-order",
    nav: "The first branded order",
    era: "Early 2000s",
    title: "One question changed the direction.",
    body: [
      "“Can you put our logo on these products?”",
      "It was a simple question from a Canara Bank manager. But it introduced a new possibility: products could carry a brand, a message and a relationship.",
      "Raj and Dinesh found a way to make it happen. Their first branded order was delivered, and a new business direction began to take shape.",
    ],
    facts: ["200 pen stands", "1,000 L folders", "Delivered in about 4–5 days"],
    more: [
      "Branding was new to them. They looked up screen printing in the Yellow Pages, found local printers, prepared samples and took them to the bank’s circle office.",
      "The client was satisfied and registered them as a vendor.",
    ],
    visual: "first-order",
    visualLabel: "Illustration: a plain pen stand and folder receive a placeholder logo, followed by an order slip and a delivered stamp.",
  },
  {
    id: "garage",
    nav: "04.04.2004",
    era: "4 April 2004",
    title: "A business finds its home.",
    body: [
      "A few more connections led to a T-shirt opportunity. That opportunity created the need for an office.",
      "The garage of their rented home became the first workplace. With limited resources but a clear sense of purpose, Multi Marketing officially began.",
    ],
    more: [
      "After the first order, they asked the Canara Bank manager for more contacts. One of them needed company T-shirts. They had no car, so the garage of the rented house became the office.",
    ],
    visual: "garage",
    visualLabel: "Illustration: a garage shutter rises to reveal a small desk, a telephone, files and product samples, with the date 04.04.2004.",
  },
  {
    id: "missing-s",
    nav: "The missing “S”",
    era: "The early years",
    title: "A missing letter. A sleepless night. A promise kept.",
    body: [
      "Their first T-shirt order had an error. The missing “S” in “Services” could have become an excuse.",
      "Instead, it became a problem to solve. They found a way to correct the embroidery through the night and delivered before the client’s event.",
    ],
    quote: { text: "Take responsibility. Don’t give up. Find a way to deliver.", by: "Raj" },
    more: [
      "They spotted the error while packing, with the client’s event the next morning. They found someone around Chamrajpet and Mysore Road who could correct it, and worked until about 2:30 a.m.",
      "The T-shirts reached the client around 8–8:30 a.m., before the 10 a.m. distribution. The client was happy.",
    ],
    visual: "missing-s",
    visualLabel: "Illustration: an embroidered word with a missing letter is inspected; through the night the letter S is stitched in, and morning arrives.",
  },
  {
    id: "many",
    nav: "One order to many",
    era: "The growth years",
    title: "One opportunity opened another door.",
    body: [
      "A successful delivery led to new connections and larger orders. The business began to grow beyond its first small workspace.",
      "More products. More people. More responsibility.",
    ],
    more: [
      "The T-shirt client introduced them to larger companies, and bigger, repeat orders followed. Within roughly two years there was a proper office and a team.",
    ],
    visual: "many",
    visualLabel: "Illustration: one T-shirt multiplies into neat stacks, and the small workspace grows into an office with a team.",
  },
  {
    id: "new-name",
    nav: "BIGGIFT",
    era: "2007",
    title: "A new name. A bigger belief.",
    body: [
      "Multi Marketing had grown, but the name was often misunderstood.",
      "In 2007, BIGGIFT emerged as the customer-facing identity. “Gift” reflected what they did. “Big” reflected how they believed they should think.",
    ],
    quote: { text: "Even if you feel small, never count yourself small. Always think big.", by: "Raj’s father" },
    more: [
      "A friend had suggested “Multi Marketing” for many products and marketing. But people confused it with multi-level marketing, which made cold calls hard.",
      "BIGGIFT gradually became the name customers recognised. Multi Marketing remains the company behind it.",
    ],
    visual: "new-name",
    visualLabel: "Illustration: the words Multi Marketing give way to the BIGGIFT logo and the tagline Options Unlimited.",
  },
  {
    id: "visibility",
    nav: "Being seen",
    era: "2005–06",
    title: "If people cannot see you, they cannot choose you.",
    body: [
      "They found ways to make the brand visible, even when the budget was limited.",
      "A barter arrangement helped them enter Justdial. An affordable exhibition stall helped them meet people face to face.",
    ],
    quote: { text: "Jo dikhta hai, wo bikta hai.", translation: "What is seen, gets chosen.", by: "Raj" },
    more: [
      "They could not afford a paid directory membership at first, so they supplied gifts to the directory’s employees in exchange for the listing.",
      "In 2006 a new organiser offered a stall at the far end of a Bangalore import–export exhibition, payable after three days. Raj held the stall budget to around ₹10,000. The stall drew strong footfall and good leads.",
    ],
    visual: "visibility",
    visualLabel: "Illustration: a directory search result highlights BIGGIFT, then an exhibition stall at the end of a hall gradually fills with visitors.",
  },
  {
    id: "difficult",
    nav: "Difficult chapters",
    era: "Along the way",
    title: "Growth is not a straight line.",
    body: [
      "There were moments when trust was tested, plans changed and the business had to begin again.",
      "Not every challenge was visible to customers. But every challenge demanded a decision: stop, or rebuild.",
      "Raj and Dinesh chose to rebuild, with experience, relationships and the belief that they could start again.",
    ],
    more: [
      "The lessons stayed: verify before you trust, take responsibility, protect the client’s trust, and be willing to start again. Some clients left in the hard years; many stayed because of the service and quality they knew.",
      "The pandemic later forced another rethink of how and where the business worked.",
    ],
    visual: "difficult",
    visualLabel: "Illustration: a journey line breaks and bends, pauses, then reconnects and continues upward.",
  },
  {
    id: "process",
    nav: "The process",
    era: "Every order",
    title: "A gift is the final result. The process is the real work.",
    body: [
      "Behind every corporate gift are decisions, suppliers, timelines, branding, packaging and quality checks.",
      "BIGGIFT brings these moving parts together, so the client receives a thoughtful, organised and dependable experience.",
    ],
    quote: { text: "We don’t work according to how the vendor wants. We work according to what the client needs.", by: "Raj" },
    more: [
      "A client may need hundreds of gifts on a tight deadline, while selection, branding and manufacturing all take time. BIGGIFT plans with a buffer, coordinates suppliers, checks incoming goods and corrects defects before dispatch.",
    ],
    visual: "process",
    visualLabel: "Illustration: a gift box moves through eight stages, gaining a product, a brand mark, a quality check and a ribbon before dispatch.",
  },
  {
    id: "we",
    nav: "We, not me",
    era: "Always",
    title: "A journey of “we”, not “me”.",
    body: [
      "Behind the business is a partnership built on trust, patience and support.",
      "Raj and Dinesh built the journey together, through uncertainty, opportunity, long nights and new beginnings.",
    ],
    quote: { text: "Raj, you keep doing what you do. I am always there at your back.", by: "Dinesh, as Raj remembers it" },
    more: [
      "Dinesh left his family business to move to Bangalore and has been, in Raj’s words, her strong pillar. “When people say there is always a woman behind a man, I say when we talk about women, there is a man in women. And that man is Dinesh in my life.”",
    ],
    visual: "we",
    visualLabel: "Illustration: two lines start apart, move toward each other and continue as one path.",
  },
  {
    id: "beyond",
    nav: "Beyond gifts",
    era: "Today",
    title: "The meaning of giving keeps growing.",
    body: [
      "As the needs of businesses changed, BIGGIFT found new ways to create meaningful experiences.",
      "Soulgreenie brings sustainability into gifting. Little Big makes employee welcomes, recognition and appreciation feel more personal.",
    ],
    visual: "beyond",
    visualLabel: "Illustration: a gift box opens into two worlds: leaves and cork for Soulgreenie, and an elegant welcome kit for Little Big, each with its logo.",
  },
  {
    id: "reach",
    nav: "A wider reach",
    era: "Now",
    title: "A wider reach. One consistent promise.",
    body: [
      "The journey moved beyond one city. When the world changed, the way of working changed too.",
      "Today, BIGGIFT’s reach is built through partnerships and coordination, connecting clients, products and possibilities across locations.",
    ],
    more: [
      "Before the pandemic, the team had begun working in Mumbai and Delhi and was planning to go further. The second wave brought the focus back to Bangalore, and partnerships now carry the work further than offices could.",
    ],
    visual: "reach",
    visualLabel: "Illustration: from Bangalore at the centre, partner lines connect outward to other places.",
  },
  {
    id: "sunrise",
    nav: "The art of giving",
    era: "Every day",
    title: "Every sunrise is a new beginning.",
    body: [
      "At the end of each day, pause. Reflect. Make things right where you can. Do not carry yesterday’s mistakes into tomorrow.",
      "For Raj, giving is not limited to a gift box. It is a way of building relationships, sharing what you have learned and creating something meaningful for others.",
    ],
    quote: { text: "Every sunrise is a new day. You have 24 hours to build it well.", by: "Raj" },
    more: [
      "“Giving is an art. Not everyone carries.” For Raj, “What can I give?” is a more meaningful question than “What can I get?”",
    ],
    visual: "sunrise",
    visualLabel: "Illustration: the sun rises over a horizon while a gift passes from one hand to another, and the journey line ties itself into a ribbon.",
  },
];

export const processSteps = [
  "Client brief",
  "Product selection",
  "Sample approval",
  "Branding and customisation",
  "Vendor coordination",
  "Quality inspection",
  "Packaging",
  "Dispatch and delivery",
];

export interface SisterBrand {
  name: string;
  tagline: string;
  positioning: string;
  body: string;
  /** Official logo (transparent SVG). `onDark` is for dark backgrounds. */
  logo: { onLight: string; onDark: string };
}

/** Taglines are the ones printed in each brand's official logo. */
export const sisterBrands: SisterBrand[] = [
  {
    name: "Soulgreenie",
    tagline: "Small gestures, big impact!",
    positioning: "Sustainable gifting",
    body: "Born from a stronger focus on sustainability and the impact of products. Eco-conscious, handmade and natural materials, including cork.",
    logo: { onLight: "/images/brands/soulgreenie-light.svg", onDark: "/images/brands/soulgreenie-dark.svg" },
  },
  {
    name: "Little Big",
    tagline: "Luxury in Every Gift",
    positioning: "Joining kits and employee gifting",
    body: "Premium joining kits, welcome kits and recognition hampers that make an employee’s first day, and every milestone after it, feel personal.",
    logo: { onLight: "/images/brands/littlebig.svg", onDark: "/images/brands/littlebig.svg" },
  },
];

export const closing = {
  title: "More than gifts. It is the joy of giving.",
  tagline: "Options Unlimited.",
  ctas: [
    { label: "Explore what we create", to: "/products" },
    { label: "Start a conversation", to: "/contact" },
  ],
};

/**
 * Left out until the client confirms (brief, section 7): the beverage-company
 * client's name and the 8,000-piece / 4–5 repeats figures; Justdial lead and
 * conversion numbers; JCI and Agrawal Samaj roles; details and dates of the
 * 2015–18 setback; international coverage; the "100% delivery" statement;
 * Kesar Chai.
 */
export const VERIFY = true;
