import axiosClient from "./axiosClient";

export interface InstagramPost {
  id: string;
  img: string;
  alt: string;
  link: string;
  /** Missing on the stand-in photos used before the feed is connected. */
  type?: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  caption?: string;
  timestamp?: string | null;
}

export const instagramApi = {
  feed: async (): Promise<InstagramPost[]> => {
    const { data } = await axiosClient.get<{ live: boolean; posts: InstagramPost[] }>("/api/v1/public/instagram");
    return data.live ? data.posts : [];
  },
};
