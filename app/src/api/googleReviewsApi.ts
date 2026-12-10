import axiosClient from './axiosClient';

export interface GoogleReviewAuthor {
  name: string;
  photo_url?: string | null;
  profile_url?: string | null;
}

export interface GoogleReview {
  author: GoogleReviewAuthor;
  rating: number;
  text: string;
  relative_time?: string | null;
  publish_time?: string | null;
  review_url?: string | null;
}

export interface GoogleReviewsResponse {
  place_name?: string | null;
  rating?: number | null;
  total_reviews: number;
  maps_url?: string | null;
  write_review_url?: string | null;
  reviews: GoogleReview[]; // Google returns at most 5
  fetched_at: string;
  stale: boolean;
}

/** Live Google Maps reviews (cached by the backend). Throws if not configured / unavailable. */
export const fetchGoogleReviews = async (): Promise<GoogleReviewsResponse> => {
  const { data } = await axiosClient.get<GoogleReviewsResponse>('/api/v1/public/google-reviews');
  return data;
};
