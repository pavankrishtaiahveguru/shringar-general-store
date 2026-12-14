export function getSafeStorefrontRedirect(search, fallback = "/") {
  const redirect = new URLSearchParams(search).get("redirect");
  if (
    !redirect ||
    !redirect.startsWith("/") ||
    redirect.startsWith("//") ||
    redirect.includes("\\")
  ) {
    return fallback;
  }

  const target = new URL(redirect, window.location.origin);
  if (target.origin !== window.location.origin) return fallback;

  let pathname;
  try {
    pathname = decodeURIComponent(target.pathname);
  } catch {
    return fallback;
  }
  if (
    !pathname.startsWith("/") ||
    pathname.startsWith("//") ||
    pathname.includes("\\") ||
    /^\/(?:admin|login|signup|guest)(?:\/|$)/.test(pathname)
  ) {
    return fallback;
  }

  return `${target.pathname}${target.search}${target.hash}`;
}
