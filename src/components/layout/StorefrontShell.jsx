"use client";

import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import CartProvider from "@/components/providers/CartProvider";
import { WishlistProvider } from "@/context/WishlistContext";
import { CustomerAuthProvider } from "@/context/CustomerAuthContext";
import { GuestSessionProvider } from "@/context/GuestSessionContext";
import { CategoriesProvider } from "@/context/CategoriesContext";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import FloatingWhatsApp from "@/components/common/FloatingWhatsApp";
import ScrollToTop from "@/components/common/ScrollToTop";
import PageTransition from "@/components/common/PageTransition";

const reducedMotion =
  process.env.NODE_ENV === "production" ? "user" : "never";

export default function StorefrontShell({ children }) {
  const pathname = usePathname();
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  // The maintenance page is a standalone page: no shop navigation, cart, wishlist,
  // or any provider that would call the (blocked) storefront API.
  const isMaintenance = pathname === "/maintenance" || pathname === "/maintenance-preview";

  if (isAdmin || isMaintenance) {
    return (
      <MotionConfig reducedMotion={reducedMotion}>
        <>
          <Toaster position="top-right" />
          {children}
        </>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion={reducedMotion}>
      <CustomerAuthProvider>
        <GuestSessionProvider>
          <CartProvider>
            <WishlistProvider>
              <CategoriesProvider>
                <div className="customer-storefront">
                  <Toaster position="top-right" />
                  <ScrollToTop />
                  <PageTransition />
                  <Navbar />
                  <main className="flex-1 flex flex-col">{children}</main>
                  <Footer />
                  <div
                    aria-hidden="true"
                    className="h-[calc(4rem+env(safe-area-inset-bottom))] shrink-0 lg:hidden"
                  />
                  <MobileBottomNav />
                  <FloatingWhatsApp />
                </div>
              </CategoriesProvider>
            </WishlistProvider>
          </CartProvider>
        </GuestSessionProvider>
      </CustomerAuthProvider>
    </MotionConfig>
  );
}
