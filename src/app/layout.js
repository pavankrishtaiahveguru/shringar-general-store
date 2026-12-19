import { Bodoni_Moda, Fraunces, Manrope } from "next/font/google";
import "./globals.css";
import StorefrontShell from "@/components/layout/StorefrontShell";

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

export const metadata = {
  title: "Shringar General Store",
  description:
    "Shop imitation jewellery, baby cradles, fancy costumes, cosmetics, general store products, and glass bangles online.",
};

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
