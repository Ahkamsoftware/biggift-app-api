/** Pieces shared by the live-feed designs. */
import React, { useState } from "react";
import { ArrowUpRight, Images, Play } from "lucide-react";
import type { InstagramPost } from "@/api/instagramApi";
import { cn } from "@/lib/utils";
import { HANDLE, PROFILE } from "./data";

export const captionOf = (post: InstagramPost) => post.caption?.trim() || (post.alt === "Instagram post" ? "" : post.alt);

export function timeAgo(timestamp?: string | null) {
  const then = timestamp ? Date.parse(timestamp.replace(/\+0000$/, "Z")) : NaN;
  if (Number.isNaN(then)) return "";
  const seconds = (then - Date.now()) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const unit = units.find(([, size]) => Math.abs(seconds) >= size);
  return unit ? format.format(Math.round(seconds / unit[1]), unit[0]) : "just now";
}

/** A post's picture. Instagram's image links can expire, so a failed one gets a stand-in. */
export function Media({ post, className, badge = true }: { post: InstagramPost; className?: string; badge?: boolean }) {
  const [broken, setBroken] = useState("");
  const Icon = post.type === "VIDEO" ? Play : post.type === "CAROUSEL_ALBUM" ? Images : null;
  return (
    <span className={cn("relative block overflow-hidden bg-gray-100", className)}>
      {broken === post.img ? (
        <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-pink-600 to-purple-600">
          <img src="/lovable-uploads/instagram.svg" alt="" className="h-8 w-8" />
        </span>
      ) : (
        <img src={post.img} alt={captionOf(post) || "Instagram post"} loading="lazy" onError={() => setBroken(post.img)} className="h-full w-full object-cover" />
      )}
      {badge && Icon && (
        <span className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white" title={post.type === "VIDEO" ? "Video" : "Album"}>
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      )}
    </span>
  );
}

/** Shown only when the posts really come from Instagram. */
export function LiveDot({ live, className }: { live: boolean; className?: string }) {
  if (!live) return null;
  return (
    <span className={cn("inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-pink-600", className)}>
      <span className="relative flex h-2 w-2">
        <span className="absolute inset-0 animate-ping rounded-full bg-pink-500" />
        <span className="relative h-2 w-2 rounded-full bg-pink-500" />
      </span>
      Live from Instagram
    </span>
  );
}

export function FollowButton({ className }: { className?: string }) {
  return (
    <a href={PROFILE} target="_blank" rel="noopener noreferrer" className={cn("inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-pink-600 to-purple-600 px-8 py-3.5 font-semibold text-white transition-transform hover:scale-105", className)}>
      Follow {HANDLE} <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
    </a>
  );
}
