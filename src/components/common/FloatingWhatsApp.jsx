"use client";

import { FaWhatsapp } from "react-icons/fa";
import { useCart } from "@/context/CartContext";
import { WHATSAPP_CHAT_URL } from "@/lib/whatsapp";

export default function FloatingWhatsApp() {
  const { isCartDrawerOpen } = useCart();

  if (isCartDrawerOpen) return null;

  return (
    <a
      href={WHATSAPP_CHAT_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Shringar General Store on WhatsApp"
      className="group fixed bottom-5 right-5 z-[100] hidden h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_30px_rgba(37,211,102,0.35)] transition-all duration-300 hover:scale-110 hover:shadow-[0_10px_35px_rgba(37,211,102,0.5)] sm:bottom-6 sm:right-6 sm:h-15 sm:w-15 lg:flex"
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-[#25D366] opacity-20" />

      <FaWhatsapp className="relative z-10 h-7 w-7 sm:h-8 sm:w-8" />
    </a>
  );
}
