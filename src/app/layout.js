import { Bodoni_Moda, Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import StorefrontShell from "@/components/layout/StorefrontShell";

const bodoniModa = Bodoni_Moda({
  variable: "--font-bodoni-moda",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-cormorant-garamond",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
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
      className={`${bodoniModa.variable} ${cormorantGaramond.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col">
        <StorefrontShell>{children}</StorefrontShell>
      </body>
    </html>
  );
}
