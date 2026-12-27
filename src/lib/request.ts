/** Helpers for reading trustworthy facts about an incoming request. */

type HeaderReader = { get(name: string): string | null };

/**
 * The visitor's IP. Cloudflare always overwrites cf-connecting-ip, whereas the
 * first x-forwarded-for entry is whatever the client sent, so trusting that one
 * first would let a bot dodge every rate limit by changing a header.
 */
export function getClientIp(headers: HeaderReader): string {
  return (
    headers.get("cf-connecting-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

const BOT_UA =
  /bot|crawl|spider|slurp|index|externalhit|facebookcatalog|preview|scan|monitor|headless|lighthouse|dataprovider|exauser|claude-|chatgpt|curl|wget|python|axios|node-fetch|go-http|okhttp|java\//i;

/** True for self-declared crawlers and scripts. Several of them run JavaScript. */
export function isBot(headers: HeaderReader): boolean {
  const ua = headers.get("user-agent");
  return !ua || BOT_UA.test(ua);
}

/** Countries whose traffic to this US directory is overwhelmingly automated. */
const BOT_HEAVY_COUNTRIES = new Set(["CN", "SG"]);

/**
 * Whether to load analytics for this request. Cloudflare supplies cf-ipcountry.
 * These visitors still get the full site; they are only left out of the stats.
 */
export function shouldTrack(headers: HeaderReader): boolean {
  const country = headers.get("cf-ipcountry")?.toUpperCase();
  return !isBot(headers) && !(country && BOT_HEAVY_COUNTRIES.has(country));
}
