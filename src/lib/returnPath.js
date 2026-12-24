// The page a customer originally asked for, carried through /maintenance?from=…
// and used to send them back when maintenance ends. It comes from the query
// string, so it is untrusted: only a plain same-origin path is accepted, and
// anything doubtful becomes null (the caller then falls back to "/").
const BASE = "http://sgs.invalid";

function isUnder(path, prefix) {
  return path === prefix || path.startsWith(`${prefix}/`);
}

export function safeReturnPath(value) {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw || raw.length > 2000) return null;
  // Must be a path on this site: one leading slash, never "//host" or "/\host".
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return null;
  // No backslashes or control characters (URL parsers silently strip/normalise them).
  if (/[\u0000-\u001f\u007f\\]/.test(raw)) return null;
  let url;
  try {
    url = new URL(raw, BASE);
  } catch {
    return null;
  }
  if (url.origin !== BASE) return null;
  // Re-check after normalisation: "/.//evil.com" becomes "//evil.com".
  if (url.pathname.startsWith("//")) return null;
  let decoded;
  try {
    decoded = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }
  if (decoded.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(decoded)) return null;
  // Never bounce back into the maintenance pages (loop), admin or the API.
  for (const blocked of ["/maintenance", "/maintenance-preview", "/admin", "/api"]) {
    if (isUnder(url.pathname.toLowerCase(), blocked) || isUnder(decoded.toLowerCase(), blocked)) return null;
  }
  // Next adds _rsc to soft-navigation requests; it is not part of the page address.
  url.searchParams.delete("_rsc");
  return `${url.pathname}${url.search}`;
}

// "/maintenance" or "/maintenance?from=<path>" for a request made during maintenance.
export function maintenanceLocation(pathname, search = "") {
  const original = safeReturnPath(`${pathname}${search}`);
  if (!original || original === "/") return "/maintenance";
  return `/maintenance?from=${encodeURIComponent(original)}`;
}
