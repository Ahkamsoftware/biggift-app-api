/**
 * ============================================
 * WHITE-LABEL BRAND CONFIGURATION
 * ============================================
 * Change these values to rebrand the entire app.
 * All components reference this single config.
 */

const OFFICE_NAME = "BIGGIFT Corporate Office";
const OFFICE_ADDRESS_LINES = [
  "1st Floor, No. 161, 4th Cross Road, Lal Bagh Road",
  "K.S. Garden, Lalbagh, Sudhama Nagar",
  "Bengaluru, Karnataka 560027",
];
// Business name + address so the pin lands on the Google listing, not just the street.
const OFFICE_MAP_QUERY = encodeURIComponent(`${OFFICE_NAME}, ${OFFICE_ADDRESS_LINES.join(", ")}`);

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
    officeName: OFFICE_NAME,
    /** Display lines for the corporate office address (footer, contact cards, PDFs). */
    addressLines: OFFICE_ADDRESS_LINES,
    address: OFFICE_ADDRESS_LINES.join(", "),
    /** Opens the Google Maps listing (directions on mobile). */
    addressMapUrl: `https://www.google.com/maps/search/?api=1&query=${OFFICE_MAP_QUERY}`,
    /** Keyless Google Maps embed for the location section. */
    mapEmbedUrl: `https://maps.google.com/maps?q=${OFFICE_MAP_QUERY}&z=17&output=embed`,
    /** 360° interior view of the corporate office on Google Street View. */
    officeStreetViewUrl: "https://www.google.com/maps/@12.9585565,77.5908812,3a,75y,200h,90t/data=!3m7!1e1!3m5!1sCIABIhBzbkatKmngmkIOdqrRc4jY!2e10!3e11!7i5952!8i2976",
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
    facebook: "https://www.facebook.com/BIGGIFT19",
    twitter: "",
    instagram: "https://www.instagram.com/official_biggift/",
    linkedin: "https://www.linkedin.com/in/biggift-in-87ab1a384/",
    pinterest: "https://in.pinterest.com/bgift1918/",
    threads: "https://www.threads.com/@official_biggift",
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
