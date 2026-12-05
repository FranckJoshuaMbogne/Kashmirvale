/**
 * Site-wide SEO settings. Change SITE_URL when a custom domain is connected —
 * canonical URLs, sitemap, structured data and the Google Merchant feed all use it.
 */
export const SITE_URL = "https://kashmirvale.lovable.app";
export const SITE_NAME = "KashmirVale";
export const CURRENCY = "INR";

export function absoluteUrl(path: string) {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

/**
 * Shipping & returns shown on product pages and sent to Google as structured data.
 * Leave a value as null until it is a real, published policy — Google penalises
 * structured data that does not match what the page / checkout actually offers.
 */
export const shopPolicy: {
  /** Flat shipping fee inside India in INR (0 = free shipping). */
  shippingFeeIndia: number | null;
  /** Business days to dispatch + deliver inside India, e.g. [1, 2] and [3, 7]. */
  handlingDays: [number, number] | null;
  transitDays: [number, number] | null;
  /** Days a buyer has to return an item; null = no return policy published yet. */
  returnDays: number | null;
} = {
  shippingFeeIndia: null,
  handlingDays: null,
  transitDays: null,
  returnDays: null,
};

/** 31 Dec of next year — Google recommends a priceValidUntil on offers. */
export function priceValidUntil() {
  return `${new Date().getFullYear() + 1}-12-31`;
}
