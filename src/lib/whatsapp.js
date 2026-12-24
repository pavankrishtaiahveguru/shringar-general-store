const WHATSAPP_NUMBER = "919739438339";

const DEFAULT_MESSAGE =
  "Hi Shringar General Store, I’m interested in your products. Could you please help me with more details?";

export const WHATSAPP_CHAT_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  DEFAULT_MESSAGE,
)}`;

// A wa.me link to the store's verified WhatsApp number with a custom first message.
export function whatsappUrl(message) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
