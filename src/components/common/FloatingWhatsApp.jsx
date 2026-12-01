"use client";

import { FaWhatsapp } from "react-icons/fa";

const WHATSAPP_NUMBER = "919739438339";

const DEFAULT_MESSAGE =
  "Hi Shringar General Store, I’m interested in your products. Could you please help me with more details?";

export default function FloatingWhatsApp() {
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    DEFAULT_MESSAGE,
  )}`;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Shringar General Store on WhatsApp"
      className="group fixed bottom-5 right-5 z-[100] flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_30px_rgba(37,211,102,0.35)] transition-all duration-300 hover:scale-110 hover:shadow-[0_10px_35px_rgba(37,211,102,0.5)] sm:bottom-6 sm:right-6 sm:h-15 sm:w-15"
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-[#25D366] opacity-20" />

      <FaWhatsapp className="relative z-10 h-7 w-7 sm:h-8 sm:w-8" />
    </a>
  );
}
