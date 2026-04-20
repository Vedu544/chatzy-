import axios from "axios";
import { config } from "dotenv";
config();

const UNSPLASH_BASE = "https://api.unsplash.com";
const ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY;

/**
 * Fetch a single relevant image URL from Unsplash for a given keyword.
 * Returns { url, photographer } or null on failure.
 */
export async function fetchSlideImage(keyword) {
  if (!ACCESS_KEY || !keyword) return null;

  try {
    const response = await axios.get(`${UNSPLASH_BASE}/search/photos`, {
      params: {
        query: keyword,
        per_page: 3,
        orientation: "landscape",
        content_filter: "high",
      },
      headers: {
        Authorization: `Client-ID ${ACCESS_KEY}`,
      },
      timeout: 8000,
    });

    const results = response.data?.results;
    if (!results || results.length === 0) return null;

    // Pick a varied result based on the keyword length (deterministic shuffle)
    const index = keyword.length % results.length;
    const photo = results[index];

    return {
      url: photo.urls?.regular || photo.urls?.full,
      photographer: photo.user?.name || "Unsplash",
    };
  } catch (error) {
    // Rate limit (429) or other error — silently degrade to solid color
    if (error.response?.status === 429) {
      console.warn("Unsplash rate limit hit — using solid backgrounds");
    } else {
      console.warn(`Unsplash fetch failed for "${keyword}":`, error.message);
    }
    return null;
  }
}

/**
 * Fetch images for all slides in parallel.
 * Returns an array of { url, photographer } | null, one per slide.
 */
export async function fetchAllSlideImages(slides) {
  const promises = slides.map((slide) =>
    fetchSlideImage(slide.background_image_keyword)
  );
  const results = await Promise.allSettled(promises);
  return results.map((r) => (r.status === "fulfilled" ? r.value : null));
}
