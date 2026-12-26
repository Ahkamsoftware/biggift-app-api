import { brandConfig } from '@/config/brandConfig';

/**
 * BIGGY's knowledge: BIGGIFT topics only.
 *
 * BIGGY runs entirely in the browser (there is no AI backend): each message is
 * matched against the topics below by keywords, and anything that matches no
 * topic gets a polite "I only help with BIGGIFT" reply.
 *
 * Only state facts the site already shows. For prices, delivery dates, payment
 * terms and similar, BIGGY points people to the team instead of guessing.
 * To teach BIGGY something new, add a topic here.
 */

export interface BiggyAction {
  label: string;
  /** In-app route, opened with react-router. */
  to?: string;
  /** External link (opens in a new tab). */
  href?: string;
}

export interface BiggyReply {
  text: string;
  actions?: BiggyAction[];
  /** Quick-reply suggestions shown under the reply. */
  suggestions?: string[];
}

interface Topic {
  id: string;
  /** Lower-case words/phrases; whole phrase matches score higher. */
  keywords: string[];
  reply: () => BiggyReply;
}

const { contact } = brandConfig;

export const whatsappUrl = (message = `Hi ${brandConfig.appName}! I'd like to know more about your corporate gifts.`) =>
  `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(message)}`;

const whatsappAction: BiggyAction = { label: 'Chat on WhatsApp', href: whatsappUrl() };

export const DEFAULT_SUGGESTIONS = ['Browse products', 'Customize with my logo', 'Bulk order / quote', 'Contact details'];

export const GREETING: BiggyReply = {
  text: `Hi, I'm BIGGY! 🎁 I'm here to help with anything about ${brandConfig.appName}: our corporate gifts, customization, brand stores, themes and more. What are you looking for?`,
  suggestions: DEFAULT_SUGGESTIONS,
};

const TOPICS: Topic[] = [
  {
    id: 'greeting',
    keywords: ['hi', 'hello', 'hey', 'hii', 'good morning', 'good afternoon', 'good evening', 'namaste'],
    reply: () => ({
      text: `Hello! 😊 How can I help you with ${brandConfig.appName} today?`,
      suggestions: DEFAULT_SUGGESTIONS,
    }),
  },
  {
    id: 'thanks',
    keywords: ['thanks', 'thank you', 'thx', 'great', 'awesome', 'cool', 'perfect'],
    reply: () => ({
      text: "You're welcome! 🎉 Anything else I can help you with?",
      suggestions: DEFAULT_SUGGESTIONS,
    }),
  },
  {
    id: 'about',
    keywords: ['about', 'who are you', 'what is biggift', 'biggift', 'big gift', 'multi marketing', 'who is', 'what do you do'],
    reply: () => ({
      text: `${brandConfig.appName} offers ${brandConfig.appTagline.toLowerCase()}: corporate gifts, custom branded merchandise and business gift solutions. ${brandConfig.appName} is a brand of ${brandConfig.companyName}, based in Bengaluru.`,
      actions: [{ label: 'About us', to: '/about-us' }],
      suggestions: ['Browse products', 'What is a Brand Store?', 'Contact details'],
    }),
  },
  {
    id: 'products',
    keywords: ['product', 'products', 'browse', 'gift', 'gifts', 'items', 'category', 'categories', 'merchandise', 'hamper', 'bottle', 'mug', 't-shirt', 'tshirt', 'bag', 'diary', 'pen', 'shop'],
    reply: () => ({
      text: 'You can browse all our corporate gifts by category and subcategory on the Products page. Hover "Products" in the top menu to jump straight to a category.',
      actions: [{ label: 'Browse products', to: '/products' }],
      suggestions: ['Customize with my logo', 'Bulk order / quote', 'Download a catalogue'],
    }),
  },
  {
    id: 'customize',
    keywords: ['custom', 'customize', 'customise', 'customization', 'customisation', 'logo', 'branding', 'brand my', 'print', 'printing', 'engrave', 'engraving', 'personalize', 'personalise', 'my logo'],
    reply: () => ({
      text: "Yes, you can add your company logo and branding to our products! Open a product and use Customize to place your design and see a live preview before you order.",
      actions: [{ label: 'Pick a product to customize', to: '/products' }],
      suggestions: ['Bulk order / quote', 'Browse products'],
    }),
  },
  {
    id: 'bulk',
    keywords: ['bulk', 'quote', 'quotation', 'price', 'prices', 'pricing', 'cost', 'rate', 'rates', 'discount', 'moq', 'minimum order', 'quantity', 'budget', 'how much'],
    reply: () => ({
      text: "Pricing depends on the product, quantity and customization, so our team prepares a quote for you. Share what you need (items, quantity, budget and timeline) and they'll get back to you quickly.",
      actions: [whatsappAction],
      suggestions: ['Contact details', 'Download a catalogue'],
    }),
  },
  {
    id: 'brandstore',
    keywords: ['brand store', 'brandstore', 'store', 'company store', 'own store', 'employee store'],
    reply: () => ({
      text: 'A Brand Store is your company\'s own branded gifting store on BIGGIFT, set up for your team. You can request one from the Brand Store page.',
      actions: [{ label: 'Request a Brand Store', to: '/brand-store' }],
      suggestions: ['Vouchers for employees', 'Contact details'],
    }),
  },
  {
    id: 'themes',
    keywords: ['theme', 'themes', 'festival', 'diwali', 'christmas', 'new year', 'occasion', 'onboarding', 'campaign', 'kit', 'kits'],
    reply: () => ({
      text: 'Our Themes are curated gift collections for occasions and campaigns. Browse them on the Themes page, or ask for a custom catalogue built for your event.',
      actions: [{ label: 'See themes', to: '/themes' }],
      suggestions: ['Download a catalogue', 'Bulk order / quote'],
    }),
  },
  {
    id: 'catalogue',
    keywords: ['catalogue', 'catalog', 'brochure', 'pdf', 'download'],
    reply: () => ({
      text: 'You can view and download our catalogues from the Catalogue page.',
      actions: [{ label: 'Open catalogues', to: '/catalogue' }],
      suggestions: ['Browse products', 'Bulk order / quote'],
    }),
  },
  {
    id: 'vouchers',
    keywords: ['voucher', 'vouchers', 'wallet', 'employee', 'employees', 'points', 'reward', 'rewards', 'client admin', 'hr'],
    reply: () => ({
      text: 'Companies can give employees gift vouchers: a client admin buys and allocates vouchers, and employees log in to use their wallet balance on gifts.',
      actions: [
        { label: 'Client admin login', to: '/login/client-admin' },
        { label: 'Employee login', to: '/login/employee' },
      ],
      suggestions: ['What is a Brand Store?', 'Contact details'],
    }),
  },
  {
    id: 'login',
    keywords: ['login', 'log in', 'sign in', 'signin', 'account', 'register', 'sign up', 'signup', 'password'],
    reply: () => ({
      text: 'You can log in from the "Login" menu at the top. There are separate logins for customers, client admins and employees.',
      actions: [{ label: 'Customer login', to: '/login/normal' }],
      suggestions: ['Vouchers for employees', 'Contact details'],
    }),
  },
  {
    id: 'delivery',
    keywords: ['delivery', 'deliver', 'shipping', 'ship', 'dispatch', 'track', 'tracking', 'order status', 'when will', 'timeline', 'how long', 'pan india'],
    reply: () => ({
      text: "Delivery timelines depend on the products, quantity and customization. Our team will confirm the exact timeline with your quote. For an existing order, check your profile after logging in, or message us on WhatsApp.",
      actions: [whatsappAction, { label: 'My profile', to: '/profile' }],
      suggestions: ['Contact details', 'Bulk order / quote'],
    }),
  },
  {
    id: 'payment',
    keywords: ['payment', 'pay', 'invoice', 'gst', 'refund', 'return', 'cancel', 'cancellation'],
    reply: () => ({
      text: 'For payments, invoices, returns or cancellations, our team will help you directly so nothing gets missed.',
      actions: [whatsappAction],
      suggestions: ['Contact details'],
    }),
  },
  {
    id: 'contact',
    keywords: ['contact', 'phone', 'call', 'number', 'email', 'mail', 'address', 'location', 'where', 'office', 'visit', 'hours', 'timing', 'timings', 'open'],
    reply: () => ({
      text:
        `📞 ${contact.phones.join(' / ')}\n` +
        `✉️ ${contact.emails[0]}\n` +
        `📍 ${contact.address}\n` +
        `🕘 ${contact.workingHours.replace('\n', ', ')}`,
      actions: [whatsappAction, { label: 'Open in Maps', href: contact.addressMapUrl }, { label: 'Office View', href: contact.officeStreetViewUrl }],
      suggestions: ['Bulk order / quote', 'Browse products'],
    }),
  },
  {
    id: 'human',
    keywords: ['human', 'agent', 'person', 'talk to', 'speak to', 'representative', 'someone', 'team', 'support', 'help me', 'whatsapp'],
    reply: () => ({
      text: `Sure! Our team is on WhatsApp at ${contact.whatsappDisplay}. Tap below to start a chat. 💬`,
      actions: [whatsappAction],
    }),
  },
  {
    id: 'blog',
    keywords: ['blog', 'blogs', 'article', 'case study', 'case studies', 'insight', 'insights', 'ideas'],
    reply: () => ({
      text: 'For gifting ideas and examples of our work, check our Blog and Case Studies.',
      actions: [
        { label: 'Blog', to: '/blog' },
        { label: 'Case studies', to: '/case-studies' },
      ],
    }),
  },
];

const OFF_TOPIC: BiggyReply = {
  text: `I'm BIGGY, and I can only help with ${brandConfig.appName}: our gifts, customization, brand stores, themes, orders and contact info. 🎁 Try one of these, or chat with our team on WhatsApp.`,
  actions: [whatsappAction],
  suggestions: DEFAULT_SUGGESTIONS,
};

const normalize = (s: string) =>
  ` ${s.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim()} `;

/** Pick the best-matching BIGGIFT topic, or the off-topic reply. */
export function getBiggyReply(message: string): BiggyReply {
  const text = normalize(message);
  let best: { topic: Topic; score: number } | null = null;

  for (const topic of TOPICS) {
    let score = 0;
    for (const kw of topic.keywords) {
      if (text.includes(` ${kw} `)) score += kw.includes(' ') ? 3 : 2; // whole word / phrase
      else if (kw.length > 4 && text.includes(kw)) score += 1;          // e.g. "customizing"
    }
    // Broad topics only win when nothing more specific matched
    if (topic.id === 'greeting' || topic.id === 'thanks') score *= 0.5;
    if (topic.id === 'products' || topic.id === 'about') score *= 0.75;
    if (score > 0 && (!best || score > best.score)) best = { topic, score };
  }

  return best ? best.topic.reply() : OFF_TOPIC;
}
