import { NextResponse } from "next/server";
import { ALWAYS_ALLOWED, decideRoute } from "./lib/maintenanceRouting.js";

// Website maintenance gate for customer pages.
//
// On each page request it asks the backend whether maintenance is on (never
// cached) and, if so, sends visitors to /maintenance. It is deliberately narrow:
//   - /admin/** is never touched (admins can always sign in and switch it off),
//   - /maintenance and /maintenance-preview are never redirected while on, so the
//     page cannot loop; /maintenance sends visitors back to the page they asked for
//     (a validated same-site path, else "/") when it is off,
//   - static assets are excluded by the matcher below,
//   - if the backend cannot be reached or answers oddly, the request goes through
//     (fail open): an API hiccup must not take the whole store offline.
//
// Limits of failing open: while maintenance is on, a check that errors or takes
// longer than CHECK_TIMEOUT_MS still serves the storefront PAGE. The backend
// guard blocks the storefront APIs separately, but it also fails open if it
// cannot read the setting. The timeout is longer than the backend's 5 s database
// connection timeout, so a slow new connection does not by itself open the gate.
const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  (process.env.NODE_ENV === "production"
    ? "https://sgs-backend-ebon.vercel.app/api"
    : "http://localhost:5050/api")
).replace(/\/+$/, "");

const CHECK_TIMEOUT_MS = 6000;

async function checkMaintenance() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_BASE}/maintenance`, {
      cache: "no-store",
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return false;
    const body = await response.json();
    return body?.data?.maintenance?.enabled === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// Single-flight: requests that arrive while a check is already in progress share
// its answer instead of each calling the API. A page load fires a burst of RSC and
// prefetch requests within milliseconds; this collapses them. It is NOT a cache:
// nothing is kept once the call finishes, so the next request always asks again
// and a switch takes effect on the very next check.
let inflight = null;
function isMaintenanceOn() {
  if (!inflight) {
    inflight = checkMaintenance().finally(() => {
      inflight = null;
    });
  }
  return inflight;
}

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  // Admin and the preview never need the API round trip.
  if (ALWAYS_ALLOWED.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return NextResponse.next();
  }
  const on = await isMaintenanceOn();
  const decision = decideRoute({
    on,
    pathname,
    search,
    fromParam: request.nextUrl.searchParams.get("from"),
  });
  if (decision.action === "redirect") {
    // Always resolved against this site's own origin: same-origin by construction.
    const response = NextResponse.redirect(new URL(decision.location, request.url), 307);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
  const response = NextResponse.next();
  if (pathname === "/maintenance" || pathname.startsWith("/maintenance/")) response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:png|jpe?g|webp|avif|gif|svg|ico|css|js|map|txt|xml|json|woff2?|ttf|mp4|webm)$).*)",
  ],
};
