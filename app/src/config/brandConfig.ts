/**
 * ============================================
 * WHITE-LABEL BRAND CONFIGURATION
 * ============================================
 * Change these values to rebrand the entire app.
 * All components reference this single config.
 */

export const brandConfig = {
  // ── App Identity ──
  appName: "BIGGIFT",
  appTagline: "Premium Corporate Gifting Solutions",
  companyName: "MULTI MARKETING",
  copyrightYear: 2025,
  copyrightText: "Copyrights © 2025 BIGGIFT. A Brand of MULTI MARKETING Company. All Rights Reserved.",

  // ── Logos & Icons ──
  logo: "/lovable-uploads/0cbd2354-fcec-42dd-9018-4a574a4b908b.png",
  logoAlt: "App Logo",
  /** Used in footer or secondary placements */
  logoSecondary: "/images/big_gift_tm.svg",
  favicon: "/favicon.ico",

  // ── Contact Info ──
  contact: {
    address: "Lakkasandra, Lakkasandra Extension, Wilson Garden, Bengaluru, Karnataka 560027",
    addressMapUrl: "https://www.google.com/maps?q=Lakkasandra,+Lakkasandra+Extension,+Wilson+Garden,+Bengaluru,+Karnataka+560027",
    phones: ["+91 7848992992", "+91 9341362214"],
    emails: ["admin@multimarketing.in", "raj@multimarketing.in"],
    workingHours: "Mon-Fri: 9:00AM-7:00PM\nSat: 10:00AM-4:00PM",
    /** WhatsApp number in international format, digits only (used for wa.me links) */
    whatsapp: "919341362214",
    whatsappDisplay: "+91 93413 62214",
  },

  // ── Social Media Links ──
  // Leave a network empty ("") to hide it; only real profiles belong here.
  social: {
    facebook: "",
    twitter: "",
    instagram: "https://www.instagram.com/official_biggift/",
    linkedin: "",
  },

  // ── Certifications ──
  // Add the real GSTIN here before displaying it anywhere.
  certifications: ["ISO 9001:2015 Certified"],

  // ── SEO ──
  seo: {
    title: "BIG GIFT - Premium Corporate Gifts & Business Solutions",
    description: "Professional corporate gifts, custom branded merchandise, and business gift solutions.",
    keywords: "corporate gifts, business gifts, branded merchandise, promotional products",
    ogImage: "/lovable-uploads/0cbd2354-fcec-42dd-9018-4a574a4b908b.png",
    url: "https://biggift.in",
  },
} as const;

export type BrandConfig = typeof brandConfig;
