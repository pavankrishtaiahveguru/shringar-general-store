import { Bodoni_Moda, Fraunces, Manrope } from "next/font/google";
import "./globals.css";
import StorefrontShell from "@/components/layout/StorefrontShell";
import { apiRequest } from "@/lib/apiClient";

const bodoniModa = Bodoni_Moda({
  variable: "--font-bodoni-moda",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  /* Only the admin uses it now. */
  preload: false,
});

/* Storefront headings and names. SOFT rounds the letter ends; see globals.css. */
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["SOFT", "WONK", "opsz"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const SITE_TITLE = "Shringar General Store";
const FALLBACK_DESCRIPTION =
  "Shop the full Shringar General Store collection online.";

function joinNames(names) {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

// The description lists whatever categories the store currently has. If the
// API is unreachable (build time, outage) it falls back to a generic sentence,
// so the layout never fails and no category names are hardcoded.
export async function generateMetadata() {
  let description = FALLBACK_DESCRIPTION;
  try {
    const response = await apiRequest("categories", {
      next: { revalidate: 3600 },
    });
    const names = (response.data?.categories || [])
      .map((category) => String(category?.name || "").trim().toLowerCase())
      .filter(Boolean);
    if (names.length) description = `Shop ${joinNames(names)} online.`;
  } catch {
    // keep the generic description
  }
  return { title: SITE_TITLE, description };
}

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${bodoniModa.variable} ${fraunces.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col">
        <StorefrontShell>{children}</StorefrontShell>
      </body>
    </html>
  );
}
