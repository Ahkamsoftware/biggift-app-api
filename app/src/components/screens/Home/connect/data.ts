/** Contact details for Get In Touch, and the posts for the Instagram section. */
import { useEffect, useState } from "react";
import { instagramApi, type InstagramPost } from "@/api/instagramApi";
import { brandConfig } from "@/config/brandConfig";

export const CONTACT = {
  officeName: brandConfig.contact.officeName,
  address: brandConfig.contact.addressLines,
  streetView: brandConfig.contact.officeStreetViewUrl,
  phones: [
    { label: "+91 7848992992", tel: "+917848992992" },
    { label: "+91 7848999090", tel: "+917848999090" },
    { label: "Toll-free: 93413 62214", tel: "9341362214" },
  ],
  emails: ["admin@multimarketing.in", "support@multimarketing.in", "connect@multimarketing.in"],
  hours: ["Monday - Friday: 9:00 AM - 7:00 PM", "Saturday: 9:30 AM - 7:00 PM", "Sunday: Closed"],
  urgentPhone: { label: "+91 93413 62214", tel: "+919341362214" },
  urgentEmail: "raj@multimarketing.in",
};

export const SUBJECTS = ["Corporate Gifting", "Bulk Orders", "Other"];
export const INTRO = "Ready To Elevate Your Corporate Gifting? Let’s Discuss Your Needs And Create Something Amazing Together.";

export const PROFILE = "https://www.instagram.com/official_biggift/";
export const HANDLE = "@Official_biggift";
export const INSTA_INTRO =
  "Stay updated with our latest corporate gifting projects, client success stories, and behind-the-scenes content from the BIGGIFT team.";
export const POSTS = [
  { img: "/images/products/polo1.jpg", alt: "Branded polo t-shirt" },
  { img: "/images/products/mug-set1.jpg", alt: "Custom printed mug set" },
  { img: "/images/products/notebook1.jpg", alt: "Branded notebook" },
  { img: "/images/products/bottle1.jpg", alt: "Custom water bottle" },
  { img: "/images/products/laptop-bag1.jpg", alt: "Branded laptop bag" },
  { img: "/images/products/pen-set1.jpg", alt: "Executive pen set" },
];

const FALLBACK: InstagramPost[] = POSTS.map((post) => ({ ...post, id: post.img, link: PROFILE }));

// asked once per page load, whichever design is showing
let request: Promise<InstagramPost[]> | null = null;

/** The latest Instagram posts; our own product photos until they arrive, or if there are none. */
export function useInstagramPosts(): { posts: InstagramPost[]; live: boolean } {
  const [posts, setPosts] = useState(FALLBACK);
  useEffect(() => {
    let on = true;
    request ??= instagramApi.feed().catch(() => {
      request = null;
      return [];
    });
    request.then((live) => on && live.length && setPosts(live));
    return () => {
      on = false;
    };
  }, []);
  return { posts, live: posts !== FALLBACK };
}
