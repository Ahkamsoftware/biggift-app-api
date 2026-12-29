export interface SceneDialog {
  speaker: string;
  text: string;
  side: "left" | "right" | "center";
}

export interface Scene {
  id: string;
  act: number;
  nav: string;
  era: string;
  title: string;
  body: string[];
  quote?: { text: string; translation?: string; by: string };
  facts?: string[];
  dialogs: SceneDialog[];
  gradient: string;
  mood: "warm" | "night" | "dramatic" | "golden" | "green" | "dark" | "dawn";
  imagePath?: string;
}

export const actNames = [
  "Origins",
  "The First Steps",
  "Building",
  "Visibility & Challenges",
  "Philosophy & Legacy",
];

export const intro = {
  kicker: "Our Story",
  title: "A journey of giving.",
  subtitle: "From a small table in Bangalore\nto a world of possibilities.",
  body: "Every business has a beginning. Ours began with a small table, a few products and a belief in the power of people.",
};

export const scenes: Scene[] = [
  /* ═══════ ACT 1: ORIGINS ═══════ */
  {
    id: "kolkata-roots",
    act: 1,
    nav: "Kolkata",
    era: "Before 2003",
    title: "Every journey starts somewhere.",
    body: [
      "Raj grew up in a business family in Kolkata. Her father's values shaped everything that came after.",
      '"Even if you feel small, never count yourself small. Always think big."',
    ],
    quote: {
      text: "Even if you feel small, never count yourself small. Always think big.",
      by: "Raj's father",
    },
    mood: "warm",
    gradient:
      "radial-gradient(ellipse at 30% 60%, #4a3520 0%, #2c1a10 50%, #1a0f08 100%)",
    imagePath: "/images/journey/scenes/kolkata-roots.png",
    dialogs: [
      {
        speaker: "Narrator",
        text: "In Kolkata, a young girl grew up watching her father build relationships through honest business.",
        side: "center",
      },
      {
        speaker: "Raj's Father",
        text: "Even if you feel small, never count yourself small. Always think big.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: "Those words stayed with her. They would shape everything that came after.",
        side: "center",
      },
    ],
  },
  {
    id: "new-beginning",
    act: 1,
    nav: "Marriage",
    era: "2003",
    title: "Two lives. One purpose.",
    body: [
      "After marriage, Raj and Dinesh prepared to leave Kolkata and begin something new together.",
      "They didn't know what lay ahead. But they knew they would build it together.",
    ],
    mood: "golden",
    gradient:
      "radial-gradient(ellipse at 50% 40%, #5a3d00 0%, #3d2800 50%, #1a1200 100%)",
    imagePath: "/images/journey/scenes/new-beginning.png",
    dialogs: [
      {
        speaker: "Narrator",
        text: "After marriage, two lives became one purpose.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "We'll build something of our own. Something meaningful.",
        side: "left",
      },
      {
        speaker: "Dinesh",
        text: "Whatever it takes. We do it together.",
        side: "right",
      },
    ],
  },
  {
    id: "moving-to-bangalore",
    act: 1,
    nav: "The move",
    era: "2003–04",
    title: "A new city. A new chapter.",
    body: [
      "Raj and Dinesh moved from Kolkata to Bangalore with a business mindset, a willingness to learn and the determination to build something of their own.",
    ],
    mood: "warm",
    gradient:
      "linear-gradient(145deg, #1a2a3e 0%, #2a3a2a 50%, #1a2a1a 100%)",
    imagePath: "/images/journey/scenes/moving-to-bangalore.png",
    dialogs: [
      {
        speaker: "Narrator",
        text: "They packed their bags and left everything familiar behind.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "A new city means new possibilities.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: "Bangalore was waiting. They just didn't know what for yet.",
        side: "center",
      },
    ],
  },
  {
    id: "starting-from-scratch",
    act: 1,
    nav: "New city",
    era: "2003–04",
    title: "Starting from scratch.",
    body: [
      "They did not know the city. They knew very few people. The language was different. Everything had to be built from zero.",
      "But they knew they had to begin somewhere.",
    ],
    mood: "warm",
    imagePath: "/images/journey/scenes/starting-from-scratch.png",
    gradient:
      "linear-gradient(145deg, #1e1e30 0%, #2a2a3e 50%, #1e2a3e 100%)",
    dialogs: [
      {
        speaker: "Narrator",
        text: "No contacts. No network. The language was different. Everything had to be built from zero.",
        side: "center",
      },
      {
        speaker: "Dinesh",
        text: "We don't know anyone here.",
        side: "right",
      },
      {
        speaker: "Raj",
        text: "Then we start by meeting everyone.",
        side: "left",
      },
    ],
  },

  /* ═══════ ACT 2: THE FIRST STEPS ═══════ */
  {
    id: "yellow-pages",
    act: 2,
    nav: "Yellow Pages",
    era: "Early 2000s",
    title: "Before Google, there were Yellow Pages.",
    body: [
      "No internet. No contacts. Just a printed directory and a willingness to call.",
      "They searched the Yellow Pages for exhibition organisers. The halls were too expensive, but small table spaces were within reach.",
    ],
    mood: "warm",
    gradient:
      "radial-gradient(ellipse at 60% 50%, #3d3018 0%, #2c2010 50%, #1a1408 100%)",
    imagePath: "/images/journey/scenes/yellow-pages.png",
    dialogs: [
      {
        speaker: "Narrator",
        text: "There was no Google. No internet. Just printed directories and a willingness to call.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "Look — exhibition organisers. We could get a small space.",
        side: "left",
      },
      {
        speaker: "Dinesh",
        text: "The halls cost too much. But a table space... we can manage that.",
        side: "right",
      },
      {
        speaker: "Narrator",
        text: "One phone call at a time, they found their way in.",
        side: "center",
      },
    ],
  },
  {
    id: "first-table",
    act: 2,
    nav: "First table",
    era: "Early 2000s",
    title: "One table. One chair. One chance.",
    body: [
      "A small weekend space at Safina Plaza became their first window into the market.",
      "They had one chair. They took turns — one hour each.",
    ],
    facts: [
      "Found through Yellow Pages",
      "₹1,000–1,500 rental",
      "Safina Plaza, Saturdays & Sundays",
      "One chair — they took turns",
    ],
    mood: "warm",
    gradient:
      "radial-gradient(ellipse at 50% 50%, #3a2c15 0%, #2a1c10 50%, #1a1008 100%)",
    imagePath: "/images/journey/scenes/first-table.png",
    dialogs: [
      {
        speaker: "Narrator",
        text: "Safina Plaza, Bangalore. A weekend market with one available table.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "₹1,000 for Saturday and Sunday. We can afford that.",
        side: "left",
      },
      {
        speaker: "Dinesh",
        text: "One chair. We'll take turns — one hour each.",
        side: "right",
      },
      {
        speaker: "Narrator",
        text: "A few pens. Some L-folders. And the beginning of everything.",
        side: "center",
      },
    ],
  },
  {
    id: "the-question",
    act: 2,
    nav: "The question",
    era: "Early 2000s",
    title: "Can you put our logo on these?",
    body: [
      "A Canara Bank manager visited the stall. He picked up a pen stand and asked a question that changed everything.",
      "Branding was new to them. But they didn't say no.",
    ],
    quote: {
      text: "Can you put our logo on these products?",
      by: "A Canara Bank manager",
    },
    mood: "golden",
    gradient:
      "radial-gradient(ellipse at 55% 45%, #4d3800 0%, #352500 50%, #1a1400 100%)",
    imagePath: "/images/journey/scenes/the-question.png",
    dialogs: [
      {
        speaker: "Narrator",
        text: "A man in a formal shirt stopped at their stall. He examined the pen stands thoughtfully.",
        side: "center",
      },
      {
        speaker: "Bank Manager",
        text: "These are nice. Can you put our logo on these products?",
        side: "right",
      },
      {
        speaker: "Narrator",
        text: "Raj and Dinesh looked at each other. They had never done branding before.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "Of course, sir. We can do that.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: "She had no idea how. But she said yes. That single question changed everything.",
        side: "center",
      },
    ],
  },
  {
    id: "first-order",
    act: 2,
    nav: "First order",
    era: "Early 2000s",
    title: "200 pen stands. 1,000 L folders. Delivered.",
    body: [
      "They searched the Yellow Pages again — this time for screen-printing vendors.",
      "Their first branded order was delivered in 4-5 days. The customer was happy.",
    ],
    facts: [
      "200 pen stands",
      "1,000 L folders",
      "Delivered in 4–5 days",
      "Registered as a vendor",
    ],
    mood: "warm",
    imagePath: "/images/journey/scenes/first-order.png",
    gradient:
      "linear-gradient(145deg, #12243a 0%, #1e3850 50%, #122a40 100%)",
    dialogs: [
      {
        speaker: "Narrator",
        text: "Back to the Yellow Pages — this time searching for screen-printing vendors.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "200 pen stands and 1,000 L-folders. With the bank's logo.",
        side: "left",
      },
      {
        speaker: "Dinesh",
        text: "We delivered in four days. The client was happy.",
        side: "right",
      },
      {
        speaker: "Narrator",
        text: "They were registered as a vendor. The first door had opened.",
        side: "center",
      },
    ],
  },

  /* ═══════ ACT 3: BUILDING ═══════ */
  {
    id: "garage",
    act: 3,
    nav: "04.04.2004",
    era: "4 April 2004",
    title: "A business finds its home.",
    body: [
      "The bank manager introduced them to more contacts. One needed company T-shirts. That opportunity created the need for an office.",
      "The garage of their rented house became the first workplace. Multi Marketing officially began.",
    ],
    mood: "warm",
    gradient:
      "radial-gradient(ellipse at 40% 55%, #3d2a14 0%, #2c1a0a 50%, #1a1008 100%)",
    imagePath: "/images/journey/scenes/garage.png",
    dialogs: [
      {
        speaker: "Narrator",
        text: "The bank manager's contacts led to more opportunities. One client needed company T-shirts.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "We need a proper workspace. The garage — we don't have a car anyway.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: "On 4th April 2004, Multi Marketing officially began in a rented garage in Bangalore.",
        side: "center",
      },
      {
        speaker: "Dinesh",
        text: "One desk. One phone. And a name on the door.",
        side: "right",
      },
    ],
  },
  {
    id: "missing-s",
    act: 3,
    nav: 'The missing "S"',
    era: "The early years",
    title: "A missing letter. A sleepless night. A promise kept.",
    body: [
      'Their first T-shirt order had an error. The missing "S" in "Services" could have become an excuse.',
      "Instead, they found someone who could correct the embroidery. Worked until 2:30 AM. Delivered by 8:30 AM.",
    ],
    quote: {
      text: "Take responsibility. Don't give up. Find a way to deliver.",
      by: "Raj",
    },
    mood: "night",
    gradient:
      "linear-gradient(180deg, #08082a 0%, #101040 50%, #08081e 100%)",
    imagePath: "/images/journey/scenes/missing-s.png",
    dialogs: [
      {
        speaker: "Narrator",
        text: "Their first T-shirt order arrived. Something was wrong.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "The 'S' in 'Services' is missing. The event is tomorrow morning.",
        side: "left",
      },
      {
        speaker: "Dinesh",
        text: "We'll fix it. There's a tailor near Chamrajpet who can help.",
        side: "right",
      },
      {
        speaker: "Narrator",
        text: "They worked until 2:30 AM. Delivered by 8:30 AM. The client never knew.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "Take responsibility. Don't give up. Find a way to deliver.",
        side: "left",
      },
    ],
  },
  {
    id: "packing-delivering",
    act: 3,
    nav: "Delivery run",
    era: "The early years",
    title: "They packed. They delivered. They did it all.",
    body: [
      "In the early days, there was no team. No delivery service. Raj and Dinesh packed products themselves and delivered them on a scooter.",
    ],
    mood: "night",
    gradient:
      "linear-gradient(145deg, #0a0a28 0%, #15153a 50%, #0a0a1e 100%)",
    imagePath: "/images/journey/scenes/packing-delivering.png",
    dialogs: [
      {
        speaker: "Narrator",
        text: "In those early days, there was no team. No delivery service.",
        side: "center",
      },
      {
        speaker: "Dinesh",
        text: "We'll take the scooter. You hold the boxes.",
        side: "right",
      },
      {
        speaker: "Raj",
        text: "Even at midnight, if the delivery is due — we go.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: "They packed, they delivered, they did it all themselves.",
        side: "center",
      },
    ],
  },
  {
    id: "growth",
    act: 3,
    nav: "Growth",
    era: "The growth years",
    title: "One opportunity opened another door.",
    body: [
      "A T-shirt client introduced them to larger companies. Orders grew to thousands of pieces.",
      "Within two years, they moved from the garage to a proper office with a team.",
    ],
    mood: "warm",
    gradient:
      "linear-gradient(145deg, #0e1e14 0%, #1a3a28 50%, #0e2a1a 100%)",
    imagePath: "/images/journey/scenes/growth.png",
    dialogs: [
      {
        speaker: "Narrator",
        text: "A T-shirt client introduced them to larger companies. Orders grew to thousands.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "Monthly repeat orders now. We need more people.",
        side: "left",
      },
      {
        speaker: "Dinesh",
        text: "Within two years — a proper office and a real team.",
        side: "right",
      },
      {
        speaker: "Narrator",
        text: "One opportunity kept opening another door.",
        side: "center",
      },
    ],
  },
  {
    id: "biggift-born",
    act: 3,
    nav: "BIGGIFT",
    era: "2007",
    title: "A new name. A bigger belief.",
    body: [
      "Multi Marketing had grown, but people confused it with multi-level marketing.",
      'In 2007, BIGGIFT became the customer-facing brand. "Gift" reflected what they did. "Big" reflected how they believed.',
    ],
    quote: {
      text: "Even if you feel small, never count yourself small. Always think big.",
      by: "Raj's father",
    },
    mood: "golden",
    gradient:
      "radial-gradient(ellipse at 50% 50%, #503c00 0%, #382500 50%, #1a1200 100%)",
    imagePath: "/images/journey/scenes/biggift-born.png",
    dialogs: [
      {
        speaker: "Narrator",
        text: "Multi Marketing had grown. But the name was causing confusion.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "People think we're a multi-level marketing company. Cold calls are impossible.",
        side: "left",
      },
      {
        speaker: "Dinesh",
        text: "We need a new name. Something that says what we do.",
        side: "right",
      },
      {
        speaker: "Raj",
        text: "'Gift' reflects our work. 'Big' reflects how Papa always told me to think.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: "In 2007, BIGGIFT was born. The belief was always bigger than the business.",
        side: "center",
      },
    ],
  },

  /* ═══════ ACT 4: VISIBILITY & CHALLENGES ═══════ */
  {
    id: "visibility",
    act: 4,
    nav: "Being seen",
    era: "2005–06",
    title: "What is seen, gets chosen.",
    body: [
      "They couldn't afford a paid directory listing. So they arranged a barter — gifts to Justdial employees in exchange for visibility.",
      "A new exhibition organiser offered an end stall for ₹10,000. The footfall was incredible.",
    ],
    quote: {
      text: "Jo dikhta hai, wo bikta hai.",
      translation: "What is seen, gets chosen.",
      by: "Raj",
    },
    mood: "warm",
    imagePath: "/images/journey/scenes/visibility.png",
    gradient:
      "linear-gradient(145deg, #122030 0%, #1e3858 50%, #2a4868 100%)",
    dialogs: [
      {
        speaker: "Narrator",
        text: "Visibility was everything. But a paid directory listing was out of reach.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "What if we give gifts to Justdial employees? In exchange for a listing.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: "The barter worked. Then came an exhibition with an end stall for ₹10,000.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "Jo dikhta hai, wo bikta hai. What is seen, gets chosen.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: "The footfall was incredible. They never looked back.",
        side: "center",
      },
    ],
  },
  {
    id: "tirupur-fraud",
    act: 4,
    nav: "The fraud",
    era: "~2006",
    title: "Not everyone is who they seem.",
    body: [
      "A supplier arrived in an Audi, showed perfect samples, promised faster delivery.",
      "The supplier vanished. The money was withdrawn. No factory, no office at the given address.",
    ],
    quote: {
      text: "Never judge a supplier by appearance. Verify the factory, office and people behind it.",
      by: "Lesson learned",
    },
    mood: "dramatic",
    imagePath: "/images/journey/scenes/tirupur-fraud.png",
    gradient:
      "linear-gradient(145deg, #1e0e0e 0%, #2a1a1a 50%, #1a0a0a 100%)",
    dialogs: [
      {
        speaker: "Narrator",
        text: "A supplier arrived in an Audi. The samples were perfect. The promises were grand.",
        side: "center",
      },
      {
        speaker: "Supplier",
        text: "I can deliver faster and cheaper than anyone else.",
        side: "right",
      },
      {
        speaker: "Narrator",
        text: "After approval, the supplier vanished. The money was withdrawn.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "I travelled to Tirupur. No factory. No office. Nothing at that address.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: "Never judge a supplier by appearance. Verify the factory and the people behind it.",
        side: "center",
      },
    ],
  },
  {
    id: "trust-betrayal",
    act: 4,
    nav: "Starting again",
    era: "2015–18",
    title: "We knew how to start from scratch.",
    body: [
      "Trusted employees started a separate business while still at BIGGIFT. Some customers left.",
      "Raj and Dinesh chose to rebuild — with experience and belief.",
    ],
    quote: {
      text: "We had done it once before, and we could do it again.",
      by: "Raj",
    },
    mood: "dramatic",
    imagePath: "/images/journey/scenes/trust-betrayal.png",
    gradient:
      "linear-gradient(145deg, #1e1e28 0%, #2a2a3a 50%, #3a3a4a 100%)",
    dialogs: [
      {
        speaker: "Narrator",
        text: "Trusted employees started a separate business — while still working at BIGGIFT.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "Some customers left. But many stayed because they trusted our quality.",
        side: "left",
      },
      {
        speaker: "Dinesh",
        text: "We did it once before. We can do it again.",
        side: "right",
      },
      {
        speaker: "Narrator",
        text: "They chose to rebuild. With experience, relationships, and belief.",
        side: "center",
      },
    ],
  },
  {
    id: "covid-reinvention",
    act: 4,
    nav: "COVID pivot",
    era: "2020–21",
    title: "When the world changed, they changed with it.",
    body: [
      "Before the pandemic, the team had started working in Mumbai and Delhi.",
      "Physical expansion gave way to partnerships. The network grew even when offices couldn't.",
    ],
    mood: "dramatic",
    imagePath: "/images/journey/scenes/covid-reinvention.png",
    gradient:
      "linear-gradient(145deg, #0e1830 0%, #1e2840 50%, #0e1830 100%)",
    dialogs: [
      {
        speaker: "Narrator",
        text: "The team had expanded to Mumbai and Delhi. Then the pandemic hit.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "Physical offices are no longer possible. We need a different model.",
        side: "left",
      },
      {
        speaker: "Dinesh",
        text: "Partnerships instead of offices. The network can still grow.",
        side: "right",
      },
      {
        speaker: "Narrator",
        text: "The world changed, and they changed with it.",
        side: "center",
      },
    ],
  },

  /* ═══════ ACT 5: PHILOSOPHY & LEGACY ═══════ */
  {
    id: "process",
    act: 5,
    nav: "The process",
    era: "Every order",
    title: "The process is the real work.",
    body: [
      "Behind every corporate gift are decisions, suppliers, timelines, branding, packaging and quality checks.",
      "BIGGIFT brings these moving parts together.",
    ],
    quote: {
      text: "We don't work according to how the vendor wants. We work according to what the client needs.",
      by: "Raj",
    },
    mood: "warm",
    imagePath: "/images/journey/scenes/process.png",
    gradient:
      "radial-gradient(ellipse at 50% 50%, #2a2018 0%, #1e1410 50%, #0a0a08 100%)",
    dialogs: [
      {
        speaker: "Narrator",
        text: "Behind every corporate gift are decisions, suppliers, timelines, and quality checks.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "We don't work according to how the vendor wants. We work according to what the client needs.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: "Client brief. Product selection. Sample approval. Branding. Vendor coordination. Quality inspection. Packaging. Delivery.",
        side: "center",
      },
      {
        speaker: "Narrator",
        text: "BIGGIFT brings it all together — so the client receives a thoughtful, dependable experience.",
        side: "center",
      },
    ],
  },
  {
    id: "we-not-me",
    act: 5,
    nav: "We, not me",
    era: "Always",
    title: 'A journey of "we", not "me".',
    body: [
      "Behind the business is a partnership built on trust, patience and support.",
      "Raj and Dinesh built the journey together — through uncertainty, opportunity, long nights and new beginnings.",
    ],
    quote: {
      text: "Raj, you keep doing what you do. I am always there at your back.",
      by: "Dinesh, as Raj remembers it",
    },
    mood: "golden",
    imagePath: "/images/journey/scenes/we-not-me.png",
    gradient:
      "radial-gradient(ellipse at 50% 50%, #3d3200 0%, #2a2000 50%, #1a1400 100%)",
    dialogs: [
      {
        speaker: "Narrator",
        text: "Behind the business is a partnership built on trust, patience, and support.",
        side: "center",
      },
      {
        speaker: "Dinesh",
        text: "Raj, you keep doing what you do. I am always there at your back.",
        side: "right",
      },
      {
        speaker: "Raj",
        text: "We built this journey together — through uncertainty, long nights, and new beginnings.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: 'It was always "we", never "me".',
        side: "center",
      },
    ],
  },
  {
    id: "family",
    act: 5,
    nav: "Family",
    era: "Always",
    title: "With family, everything is possible.",
    body: [
      "Dinesh's unwavering support. Dev's love and pride.",
      "The business grew because the people behind it grew together.",
    ],
    mood: "golden",
    imagePath: "/images/journey/scenes/family.png",
    gradient:
      "radial-gradient(ellipse at 50% 50%, #3d2a10 0%, #2c1a08 50%, #1a1008 100%)",
    dialogs: [
      {
        speaker: "Narrator",
        text: "Dinesh's unwavering support. Dev's love and pride.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "Every achievement belongs to the family that made it possible.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: "The business grew because the people behind it grew together.",
        side: "center",
      },
    ],
  },
  {
    id: "soulgreenie",
    act: 5,
    nav: "Soulgreenie",
    era: "Today",
    title: "Small gestures, big impact.",
    body: [
      "Soulgreenie was born from a focus on sustainability — eco-conscious, handmade products from natural materials.",
      "Gifting should not always mean something disposable.",
    ],
    mood: "green",
    imagePath: "/images/journey/scenes/soulgreenie.png",
    gradient:
      "linear-gradient(145deg, #0a1a0e 0%, #1a3018 50%, #0a2008 100%)",
    dialogs: [
      {
        speaker: "Narrator",
        text: "Gifting should not always mean something disposable.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "Soulgreenie is about sustainability — eco-conscious, handmade products from natural materials.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: "Small gestures, big impact. A new chapter in conscious corporate gifting.",
        side: "center",
      },
    ],
  },
  {
    id: "little-big",
    act: 5,
    nav: "Little Big",
    era: "Today",
    title: "Luxury in every gift.",
    body: [
      "When a new employee joins, the first experience matters.",
      "Little Big makes employee welcomes, recognition and appreciation feel personal.",
    ],
    mood: "dark",
    imagePath: "/images/journey/scenes/little-big.png",
    gradient:
      "linear-gradient(145deg, #0e0e1a 0%, #1a1a2e 50%, #0e0e18 100%)",
    dialogs: [
      {
        speaker: "Narrator",
        text: "When a new employee joins, the first experience matters.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "A welcome kit should make someone feel valued. That's what Little Big does.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: "Employee welcomes, recognition, and appreciation — made personal and premium.",
        side: "center",
      },
    ],
  },
  {
    id: "wider-reach",
    act: 5,
    nav: "Wider reach",
    era: "Now",
    title: "A wider reach. One consistent promise.",
    body: [
      "The journey moved beyond one city. Partnerships now carry the work further than offices could.",
      "Connecting clients, products and possibilities across locations.",
    ],
    mood: "warm",
    imagePath: "/images/journey/scenes/wider-reach.png",
    gradient:
      "linear-gradient(145deg, #0e1a30 0%, #1e3858 50%, #0e2848 100%)",
    dialogs: [
      {
        speaker: "Narrator",
        text: "The journey moved beyond one city.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "Partnerships carry our work further than offices ever could.",
        side: "left",
      },
      {
        speaker: "Dinesh",
        text: "One consistent promise. Across every location.",
        side: "right",
      },
      {
        speaker: "Narrator",
        text: "Connecting clients, products, and possibilities — across India.",
        side: "center",
      },
    ],
  },
  {
    id: "sunrise",
    act: 5,
    nav: "Sunrise",
    era: "Every day",
    title: "Every sunrise is a new beginning.",
    body: [
      "At the end of each day, pause. Reflect. Make things right where you can.",
      "For Raj, giving is not limited to a gift box. It is a way of building relationships.",
    ],
    quote: {
      text: "Every sunrise is a new day. You have 24 hours to build it well.",
      by: "Raj",
    },
    mood: "dawn",
    gradient:
      "radial-gradient(ellipse at 50% 90%, #6b3000 0%, #4a2000 30%, #2a1000 60%, #1a0800 100%)",
    imagePath: "/images/journey/scenes/sunrise.png",
    dialogs: [
      {
        speaker: "Narrator",
        text: "At the end of each day — pause. Reflect. Make things right where you can.",
        side: "center",
      },
      {
        speaker: "Raj",
        text: "Every sunrise is a new day. You have 24 hours to build it well.",
        side: "left",
      },
      {
        speaker: "Narrator",
        text: "For Raj, giving is not limited to a gift box. It is a way of building relationships and creating something meaningful.",
        side: "center",
      },
      {
        speaker: "Narrator",
        text: "And this story? It's still being written.",
        side: "center",
      },
    ],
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
