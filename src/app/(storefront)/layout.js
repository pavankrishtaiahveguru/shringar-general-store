import { apiRequest } from "@/lib/apiClient";
import { FALLBACK_DESCRIPTION, SITE_TITLE } from "@/lib/siteMetadata";

// Keeps prerendered storefront pages refreshing hourly, including those that
// share the build-time category request below and so never fetch themselves.
export const revalidate = 3600;

function joinNames(names) {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

function requestCategories() {
  return apiRequest("categories", { next: { revalidate: 3600 } });
}

// A build prerenders many pages, and a failed response (for example the 503 sent
// during maintenance) is never cached, so each page would ask again. During a
// build only, each build worker asks once and reuses the answer or the failure.
let buildRequest = null;
function loadCategories() {
  if (process.env.NEXT_PHASE !== "phase-production-build") {
    return requestCategories();
  }
  buildRequest ||= requestCategories();
  return buildRequest;
}

// The description lists whatever categories the store currently has. If the
// API is unreachable (build time, outage) it falls back to a generic sentence,
// so the layout never fails and no category names are hardcoded.
export async function generateMetadata() {
  let description = FALLBACK_DESCRIPTION;
  try {
    const response = await loadCategories();
    const names = (response.data?.categories || [])
      .map((category) => String(category?.name || "").trim().toLowerCase())
      .filter(Boolean);
    if (names.length) description = `Shop ${joinNames(names)} online.`;
  } catch {
    // keep the generic description
  }
  return { title: SITE_TITLE, description };
}

export default function StorefrontLayout({ children }) {
  return children;
}
