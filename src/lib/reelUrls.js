const INSTAGRAM_HOSTS = new Set(["instagram.com", "www.instagram.com"]);
const REEL_PATH = /^\/(reel|reels|p)\/([A-Za-z0-9_-]{5,40})\/?$/i;
const UPLOAD_PATH = /^\/uploads\/instagram-reels\/[\w-]+\/[\w-]+\.(?:mp4|webm)$/i;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const BLOCKED_VIDEO_HOST = /(^|\.)(instagram\.com|cdninstagram\.com)$/i;

/* Canonical Instagram post URL without tracking parameters, or null.
   Keep in step with sgs-backend/src/validators/reelValidators.js. */
export function getReelPageUrl(reelUrl) {
  try {
    const url = new URL(reelUrl);
    if (url.protocol !== "https:" || !INSTAGRAM_HOSTS.has(url.hostname)) return null;
    const match = url.pathname.match(REEL_PATH);
    if (!match) return null;
    const kind = match[1].toLowerCase() === "p" ? "p" : "reel";
    return `https://www.instagram.com/${kind}/${match[2]}/`;
  } catch {
    return null;
  }
}

/* An uploaded file: a reel upload path, or an https URL (http on localhost only).
   Instagram pages and CDN links are never video sources. */
export function getPlayableVideoUrl(value, apiOrigin) {
  if (typeof value !== "string") return null;
  const source = value.trim();
  try {
    if (UPLOAD_PATH.test(source)) {
      return apiOrigin ? new URL(source, apiOrigin).toString() : source;
    }
    const url = new URL(source);
    const secure =
      url.protocol === "https:" ||
      (url.protocol === "http:" && LOCAL_HOSTS.has(url.hostname));
    if (!secure || BLOCKED_VIDEO_HOST.test(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}
