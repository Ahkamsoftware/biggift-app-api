import React from "react";
import type { InstagramPost } from "@/api/instagramApi";
import Ticker from "@/motion/Ticker";
import { INSTA_INTRO, useInstagramPosts } from "./data";
import { captionOf, FollowButton, LiveDot, Media, timeAgo } from "./instaParts";

function Card({ post }: { post: InstagramPost }) {
  return (
    <li className="mr-5 w-52 shrink-0 md:w-64">
      <a href={post.link} target="_blank" rel="noopener noreferrer" className="group block overflow-hidden rounded-3xl border border-white/10 bg-white/5 transition-colors hover:border-pink-400">
        <Media post={post} className="aspect-[4/5] w-full" />
        {/* fixed height, so posts with and without captions line up */}
        <span className="block h-24 p-4 text-left">
          <span className="line-clamp-2 text-sm text-white/90">{captionOf(post)}</span>
          <span className="mt-1 block text-xs text-white/50">{timeAgo(post.timestamp)}</span>
        </span>
      </a>
    </li>
  );
}

/** The feed drifts past on a dark stage, two rows once there are enough posts. */
export default function InstagramFeed() {
  const { posts, live } = useInstagramPosts();
  const rows = posts.length >= 8 ? [posts.filter((_, i) => i % 2 === 0), posts.filter((_, i) => i % 2 === 1)] : [posts];

  return (
    <section className="w-full overflow-hidden bg-[#17121c] py-20 text-center text-white">
      <div className="px-6">
        <LiveDot live={live} className="text-pink-400" />
        <h2 className="mt-2 text-4xl font-bold md:text-6xl">Follow Us On <span className="text-pink-400">Instagram</span></h2>
        <p className="mx-auto mt-4 max-w-2xl text-white/70">{INSTA_INTRO}</p>
      </div>
      <div className="mt-12 space-y-5">
        {/* a handful of posts stands still, rather than repeating itself across the screen */}
        {posts.length < 5 ? (
          <ul className="flex flex-wrap justify-center gap-y-5 pl-5">
            {posts.map((post) => <Card key={post.id} post={post} />)}
          </ul>
        ) : rows.map((row, i) => (
          // the key restarts the measuring when live posts replace the stand-ins
          <Ticker key={`${i}-${row[0]?.id}-${row.length}`} direction={i % 2 ? "right" : "left"} speed={35} hoverFactor={0} fadeWidth={80}>
            {row.map((post) => <Card key={post.id} post={post} />)}
          </Ticker>
        ))}
      </div>
      <FollowButton className="mt-10" />
    </section>
  );
}
