import type { Contact } from "@/lib/catalog";

/** wa.me link for the admin-configured WhatsApp number, or null if none is set. */
export function whatsappLink(
  contact: Contact,
  message = "Hi KashmirVale! I'd like to plan a Kashmir trip.",
) {
  const digits = (contact.whatsapp || "").replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function telLink(contact: Contact) {
  const phone = (contact.phone || "").replace(/[^\d+]/g, "");
  return phone ? `tel:${phone}` : null;
}
