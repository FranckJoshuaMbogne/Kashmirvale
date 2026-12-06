import { whatsappLink } from "@/lib/contact";
import { useFeatureFlags } from "@/lib/settings";
import { useContact } from "@/lib/site-content";
import { WhatsAppIcon } from "@/components/brand/SectionHeading";

/** Round WhatsApp button pinned bottom-left (the AI assistant lives bottom-right). */
export function FloatingWhatsApp() {
  const { data: contact } = useContact();
  const { data: flags } = useFeatureFlags();
  const wa = whatsappLink(contact);
  if (!wa || !flags.whatsapp_button) return null;
  return (
    <a
      href={wa}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 left-5 z-40 flex size-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-elegant ring-8 ring-whatsapp/20 transition-transform hover:scale-105"
    >
      <WhatsAppIcon className="size-6" />
    </a>
  );
}
