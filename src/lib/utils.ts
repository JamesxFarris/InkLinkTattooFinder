export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  return phone;
}

export function capitalize(text: string): string {
  return text
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export function unslugify(slug: string): string {
  return slug
    .replace(/-/g, " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function listingUrl(listing: { slug: string; city: { slug: string; state: { slug: string } } }) {
  return `/tattoo-shops/${listing.city.state.slug}/${listing.city.slug}/${listing.slug}`;
}

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return text.slice(0, length).trimEnd() + "...";
}

export function ensureHttps(url: string): string {
  if (url.startsWith("http://")) return url.replace("http://", "https://");
  return url;
}

/**
 * Make a stored shop link safe to use as an href. Imported data contains bare
 * hosts ("www.instagram.com/x"), which browsers treat as a path on our own site,
 * and pasted embed code. Returns null when there is no usable link.
 */
export function externalUrl(url: string | null | undefined): string | null {
  const raw = url?.trim();
  if (!raw || /[\s<>"]/.test(raw)) return null;
  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\/\//, "")}`;
  try {
    const parsed = new URL(candidate);
    const isWeb = parsed.protocol === "https:" || parsed.protocol === "http:";
    return isWeb && parsed.hostname.includes(".") ? parsed.href : null;
  } catch {
    return null;
  }
}

/** Domains that Next.js Image can optimize (must match next.config.ts remotePatterns). */
const OPTIMIZABLE_HOSTS = [
  "res.cloudinary.com",
  "lh3.googleusercontent.com",
  "lh5.googleusercontent.com",
  "streetviewpixels-pa.googleapis.com",
  "maps.googleapis.com",
  "images.unsplash.com",
  "images.pexels.com",
];

/** Returns true if the URL is on a domain listed in next.config.ts remotePatterns. */
export function isOptimizableImage(url: string): boolean {
  try {
    const hostname = new URL(url).hostname;
    return OPTIMIZABLE_HOSTS.some((h) => hostname === h);
  } catch {
    return false;
  }
}

export const SITE_NAME = "InkLink Tattoo Finder";
export const SITE_DESCRIPTION =
  "Find the best tattoo artists and shops near you. Browse by style, city, and compare Google ratings.";
export const ITEMS_PER_PAGE = 12;

/** Minimum active listings for a city to get its own dedicated page.
 *  Cities below this threshold have their shops shown inline on the state page. */
export const CITY_PAGE_MIN_LISTINGS = 10;

/** Minimum matching listings for a city+style page to be indexed and sitemapped.
 *  Pages below this are still reachable (noindex, follow) but don't spend crawl budget. */
export const STYLE_PAGE_MIN_LISTINGS = 3;

/** Whether a city+style page is one we ask Google to list. */
export function hasStylePage(cityListings: number, styleListings: number): boolean {
  return cityListings >= CITY_PAGE_MIN_LISTINGS && styleListings >= STYLE_PAGE_MIN_LISTINGS;
}

/** Where a city link should go: its own page, or its section of the state page. */
export function cityHref(stateSlug: string, citySlug: string, cityListings: number): string {
  return cityListings >= CITY_PAGE_MIN_LISTINGS
    ? `/tattoo-shops/${stateSlug}/${citySlug}`
    : `/tattoo-shops/${stateSlug}#city-${citySlug}`;
}

/** The street part of an address that may already end in "Austin, TX 78704, USA". */
export function streetAddress(
  address: string | null | undefined,
  city: string,
  stateAbbr: string
): string | null {
  if (!address) return null;
  const escaped = city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const tail = new RegExp(`(^|,)\\s*${escaped}\\s*,?\\s*${stateAbbr}\\b.*$`, "i");
  return address.replace(tail, "").trim().replace(/,$/, "") || null;
}

/** Only allow redirects to our own pages, never to another site. */
export function safeCallbackUrl(url: string | null): string {
  return url && /^\/(?![/\\])/.test(url) ? url : "/dashboard";
}
