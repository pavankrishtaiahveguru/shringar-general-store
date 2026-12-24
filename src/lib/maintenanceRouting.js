import { maintenanceLocation, safeReturnPath } from "./returnPath.js";

// Paths the maintenance gate never touches: admins must always be able to sign in
// and switch maintenance off, and the admin preview is a plain presentational page.
export const ALWAYS_ALLOWED = ["/admin", "/maintenance-preview"];

function isUnder(pathname, prefix) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

// The whole routing decision, with no I/O so it can be tested exhaustively.
//   on          - is maintenance enabled right now (fresh from the API)
//   pathname    - requested path;  search - its query string (with "?") or ""
//   fromParam   - the ?from= value when the request is for /maintenance
// Returns { action: "next" } or { action: "redirect", location } where location
// is always a same-site path.
export function decideRoute({ on, pathname, search = "", fromParam = null }) {
  if (ALWAYS_ALLOWED.some((prefix) => isUnder(pathname, prefix))) return { action: "next" };
  const onMaintenancePage = isUnder(pathname, "/maintenance");
  if (on && !onMaintenancePage) return { action: "redirect", location: maintenanceLocation(pathname, search) };
  if (!on && onMaintenancePage) return { action: "redirect", location: safeReturnPath(fromParam) || "/" };
  return { action: "next" };
}
