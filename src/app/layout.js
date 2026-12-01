import { Bodoni_Moda, Manrope } from "next/font/google";
import "./globals.css";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import CartProvider from "@/components/providers/CartProvider";
import { WishlistProvider } from "@/context/WishlistContext";
import { Toaster } from "sonner";
import FloatingWhatsApp from "@/components/common/FloatingWhatsApp";
import ScrollToTop from "@/components/common/ScrollToTop";

const bodoniModa = Bodoni_Moda({
  variable: "--font-bodoni-moda",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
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
      className={`${bodoniModa.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col">
        <CartProvider>
          <WishlistProvider>
            <Toaster position="top-right" />
            <ScrollToTop />
            <Navbar />
            <main className="flex-1 flex flex-col">{children}</main>
            <Footer />
            <FloatingWhatsApp />
          </WishlistProvider>
        </CartProvider>
      </body>
    </html>
  );
}
