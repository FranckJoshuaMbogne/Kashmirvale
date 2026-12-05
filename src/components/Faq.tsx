import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useFaq, useSectionStyles } from "@/lib/site-content";
import { Reveal } from "./Reveal";
import { SectionHeading } from "@/components/brand/SectionHeading";
import { useContact } from "@/lib/site-content";
import { whatsappLink } from "@/lib/contact";

export function Faq() {
  const { data: faq } = useFaq();
  const { data: styles } = useSectionStyles();
  const [open, setOpen] = useState<number | null>(0);
  const { data: contact } = useContact();
  const wa = whatsappLink(contact, "Hi KashmirVale! I have a question about a Kashmir trip.");
  return <section id="faq" className="mx-auto grid max-w-7xl scroll-mt-24 gap-10 px-5 py-20 sm:px-6 sm:py-24 lg:grid-cols-[0.8fr_1.2fr]">
    <Reveal><SectionHeading eyebrow="FAQ" title={styles.faq_title} subtitle="Still unsure? Message us — a local planner usually replies within the day." />{wa ? <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-whatsapp mt-6 px-6 py-3 text-sm">Ask on WhatsApp</a> : null}</Reveal>
    <div className="space-y-3">
      {faq.map((item, i) => <div key={`${item.q}-${i}`} className={`rounded-2xl border px-5 transition-colors ${open === i ? "border-brand bg-brand-soft" : "border-border bg-card"}`}>
        <Button type="button" variant="ghost" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex h-auto min-h-14 w-full justify-between whitespace-normal rounded-none px-0 py-4 text-left text-base font-semibold hover:bg-transparent">
          <span>{item.q}</span><ChevronDown className={`size-4 shrink-0 transition-transform ${open === i ? "rotate-180" : ""}`} />
        </Button>
        {open === i ? <p className="max-w-3xl pb-5 pr-8 text-sm leading-relaxed text-muted-foreground">{item.a}</p> : null}
      </div>)}
    </div>
  </section>;
}