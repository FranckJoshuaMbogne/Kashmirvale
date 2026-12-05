import { ArrowRight, Check, ShoppingBag } from "lucide-react";

import heroImg from "@/assets/hero-kashmir.jpg";
import gulmargImg from "@/assets/dest-gulmarg.jpg";
import pahalgamImg from "@/assets/dest-pahalgam.jpg";
import { useCart } from "@/lib/cart";
import { whatsappLink } from "@/lib/contact";
import { formatINR } from "@/lib/products";
import { useContact, usePackages, useSectionStyles } from "@/lib/site-content";
import { SectionHeading, WhatsAppIcon } from "@/components/brand/SectionHeading";
import { Reveal } from "./Reveal";

const packageImages = [heroImg, pahalgamImg, gulmargImg];

export function Packages() {
  const { addItem } = useCart();
  const { data: plans } = usePackages();
  const { data: sectionStyles } = useSectionStyles();
  const { data: contact } = useContact();

  return (
    <section id="packages" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 sm:px-6 sm:py-24">
      <Reveal>
        <SectionHeading
          eyebrow="Our top sellers"
          title={sectionStyles.packages_title}
          subtitle="Hand-built Kashmir itineraries — houseboat nights, valley days and snow in Gulmarg. Every one can be tailored."
        />
      </Reveal>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {plans.map((p, i) => {
          const wa = whatsappLink(
            contact,
            `Hi KashmirVale! I'm interested in the ${p.name} package. Can you share dates and pricing?`,
          );
          const [nights, ...route] = p.features;
          return (
            <Reveal key={p.id ?? p.name} delay={i}>
              <article
                className={`relative flex h-full flex-col overflow-hidden rounded-[1.25rem] border bg-card shadow-soft transition-shadow hover:shadow-elegant ${p.featured ? "border-brand ring-4 ring-brand/15" : "border-border"}`}
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <img
                    src={packageImages[i % packageImages.length]}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 size-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  {p.featured && (
                    <span className="absolute left-4 top-4 rounded-full bg-brand px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-white">
                      Most popular
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white">
                    <div>
                      <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-white/80">
                        Kashmir
                      </p>
                      <h3 className="font-display text-2xl font-bold">{p.name}</h3>
                    </div>
                    {nights && (
                      <span className="shrink-0 rounded-full bg-black/45 px-3 py-1 text-[0.62rem] font-bold uppercase tracking-[0.14em] backdrop-blur-md">
                        {nights}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <ul className="mb-5 flex-1 space-y-2.5">
                    {route.map((f) => (
                      <li
                        key={f}
                        className="flex items-start gap-2.5 text-sm text-muted-foreground"
                      >
                        <Check className="mt-0.5 size-4 shrink-0 text-link" /> {f}
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-end justify-between gap-3 border-t border-border pt-4">
                    <div>
                      <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                        Starts from
                      </p>
                      <p className="font-display text-2xl font-bold">
                        {formatINR(p.price)}{" "}
                        <span className="text-xs font-medium text-muted-foreground">{p.unit}</span>
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        addItem({
                          id: `trip-${p.id}`,
                          name: `${p.name} (${p.unit})`,
                          price: p.price,
                        })
                      }
                      aria-label={`Add ${p.name} to cart`}
                      className="btn-brand px-4 py-2 text-sm"
                    >
                      <ShoppingBag className="size-3.5" /> Book
                    </button>
                  </div>
                  {wa && (
                    <a
                      href={wa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-whatsapp mt-3 w-full px-4 py-2.5 text-sm"
                    >
                      <WhatsAppIcon /> Enquire on WhatsApp <ArrowRight className="size-3.5" />
                    </a>
                  )}
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
