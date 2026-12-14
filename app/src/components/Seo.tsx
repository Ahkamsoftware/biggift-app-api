import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";

export const SITE_URL = "https://biggift.in";
export const SITE_NAME = "BIGGIFT";
const DEFAULT_DESCRIPTION =
  "Professional corporate gifts, custom branded merchandise, and business gift solutions.";

type SeoProps = {
  /** Page title without the site name. */
  title?: string;
  description?: string;
  /** Keep this page out of search results (accounts, dashboards, checkout). */
  noindex?: boolean;
  image?: string;
};

/** Per-page head tags. Later (deeper) instances override earlier ones. */
export const Seo = ({ title, description, noindex, image }: SeoProps) => {
  const { pathname } = useLocation();
  const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} - Premium Corporate Gifts & Business Solutions`;
  const url = `${SITE_URL}${pathname === "/" ? "/" : pathname.replace(/\/+$/, "")}`;
  const desc = description?.trim() ? description.trim().slice(0, 160) : DEFAULT_DESCRIPTION;
  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <link rel="canonical" href={url} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      {image && <meta property="og:image" content={image} />}
      <meta name="robots" content={noindex ? "noindex, nofollow" : "index, follow"} />
    </Helmet>
  );
};

type RouteMeta = { title?: string; description?: string; noindex?: boolean };

/** Prefix rules, most specific first. */
const ROUTES: Array<[RegExp, RouteMeta]> = [
  [/^\/$/, {}],
  [/^\/products\/[^/]+\/customize/, { title: "Customise product", noindex: true }],
  [/^\/products/, { title: "Products", description: "Browse corporate gifts: apparel, drinkware, bags, electronics and more, ready for your branding." }],
  [/^\/product\//, { title: "Product" }],
  [/^\/themes\/[^/]+/, { title: "Gift theme" }],
  [/^\/themes/, { title: "Gift themes", description: "Curated corporate gift themes for onboarding, festivals, events and milestones." }],
  [/^\/blog\/[^/]+/, { title: "Blog" }],
  [/^\/blog/, { title: "Blog", description: "Ideas and guides on corporate gifting, employee engagement and branded merchandise." }],
  [/^\/case-studies\/[^/]+/, { title: "Case study" }],
  [/^\/case-studies/, { title: "Case studies", description: "How companies use BIGGIFT for onboarding kits, events and employee rewards." }],
  [/^\/catalogue/, { title: "Catalogues", description: "Download BIGGIFT corporate gifting catalogues." }],
  [/^\/brand-store/, { title: "Brand store", description: "Your own branded merchandise store for employees and partners." }],
  [/^\/our-journey/, { title: "A Journey of Giving", description: "The BIGGIFT story: from a weekend table in Bangalore to a world of giving. A journey built on people, relationships and resilience." }],
  [/^\/about-us/, { title: "About us", description: "BIGGIFT, a brand of MULTI MARKETING, has been delivering corporate gifting solutions from Bengaluru." }],
  [/^\/contact/, { title: "Contact us", description: "Talk to the BIGGIFT team about corporate gifts, bulk orders and brand stores." }],
  [/^\/login/, { title: "Sign in", noindex: true }],
  [/^\/forgot-password/, { title: "Reset password", noindex: true }],
  [/^\/setup-password/, { title: "Set your password", noindex: true }],
  [/^\/profile/, { title: "My account", noindex: true }],
  [/^\/client-employee/, { title: "Employee portal", noindex: true }],
  [/^\/client-admin/, { title: "Client admin", noindex: true }],
  [/^\/admin/, { title: "Admin", noindex: true }],
];

/** Mounted once inside the router: sensible head tags for every route. */
export const RouteSeo = () => {
  const { pathname } = useLocation();
  const match = ROUTES.find(([re]) => re.test(pathname));
  if (!match) return <Seo title="Page not found" noindex />;
  return <Seo {...match[1]} />;
};
