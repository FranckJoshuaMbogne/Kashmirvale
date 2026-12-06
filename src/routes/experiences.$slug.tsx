import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Check, Clock, Info, MapPin, Phone, Plus, Sparkles, Tag } from "lucide-react";

import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { Reveal } from "@/components/Reveal";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { iconMap } from "@/components/Experiences";
import { WhatsAppIcon } from "@/components/brand/SectionHeading";
import { useCart } from "@/lib/cart";
import { defaultExperiences, experienceSlug, resolveImage } from "@/lib/catalog";
import { telLink, whatsappLink } from "@/lib/contact";
import { formatINR } from "@/lib/products";
import { absoluteUrl } from "@/lib/seo";
import { useContact, useExperiences } from "@/lib/site-content";

export const Route = createFileRoute("/experiences/$slug")({
  head: ({ params }) => {
    const x = defaultExperiences.find((e) => experienceSlug(e) === params.slug);
    const title = x ? `${x.name} in Kashmir | KashmirVale` : "Kashmir Experiences | KashmirVale";
    const description = x
      ? `${x.desc} ${x.location ? `Location: ${x.location}.` : ""} From ${formatINR(x.price)} ${x.unit}.`
      : "Kashmir experiences and activities with KashmirVale.";
    const url = absoluteUrl(`/experiences/${params.slug}`);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        ...(x?.image
          ? [{ property: "og:image", content: absoluteUrl(resolveImage(x.image)) }]
          : []),
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: ExperiencePage,
});

function ExperiencePage() {
  const { slug } = Route.useParams();
  const { data: experiences } = useExperiences();
  const { data: contact } = useContact();
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const x = experiences.find((e) => experienceSlug(e) === slug);

  if (!x) {
    return (
      <main className="min-h-screen bg-background">
        <Navbar />
        <section className="mx-auto max-w-3xl px-6 pb-24 pt-40 text-center">
          <h1 className="text-3xl font-bold">We couldn’t find that experience</h1>
          <Link to="/" hash="experiences" className="btn-brand mt-6 px-6 py-3">
            See all experiences
          </Link>
        </section>
        <Footer />
      </main>
    );
  }

  const Icon = iconMap[x.icon as keyof typeof iconMap] ?? Sparkles;
  const image = resolveImage(x.image);
  const wa = whatsappLink(
    contact,
    `Hi KashmirVale! I'd like to book the ${x.name}. Is it available on my dates?`,
  );
  const tel = telLink(contact);
  const related = experiences.filter((e) => e.id !== x.id && e.category === x.category).slice(0, 3);
  const facts = [
    { icon: Clock, label: "Duration", value: x.duration ?? "Flexible" },
    { icon: MapPin, label: "Where", value: x.location ?? "Kashmir" },
    { icon: Tag, label: "Category", value: x.category },
    { icon: Icon, label: "Type", value: x.badge },
  ];

  function add() {
    if (!x) return;
    addItem({ id: x.id, name: x.name, price: x.price, image });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  }

  return (
    <main className="overflow-x-hidden bg-background">
      <Navbar />
      <section className="relative min-h-[28rem] overflow-hidden pt-[4.5rem] text-white">
        <img
          src={image}
          alt={x.name}
          fetchPriority="high"
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[oklch(0.17_0.07_290/0.92)] via-[oklch(0.17_0.07_290/0.35)] to-[oklch(0.17_0.07_290/0.15)]" />
        <div className="relative mx-auto flex min-h-[23.5rem] max-w-7xl flex-col justify-end px-5 pb-10 pt-10 sm:px-6">
          <Link
            to="/"
            hash="experiences"
            className="mb-auto inline-flex w-fit items-center gap-2 rounded-full bg-black/30 px-4 py-2 text-sm font-semibold backdrop-blur-sm hover:bg-black/40"
          >
            <ArrowLeft className="size-4" /> All experiences
          </Link>
          <Reveal>
            <span className="inline-flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-white/85">
              <Icon className="size-3.5 text-saffron" /> {x.category}
            </span>
            <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.03em] sm:text-6xl">
              {x.name}
            </h1>
            <p className="mt-4 max-w-2xl text-base text-white/90 sm:text-lg">{x.desc}</p>
          </Reveal>
        </div>
      </section>

      <section className="border-b border-border bg-muted">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-5 py-5 sm:px-6 lg:grid-cols-4">
          {facts.map(({ icon: FIcon, label, value }) => (
            <div key={label} className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card text-link">
                <FIcon className="size-4" />
              </span>
              <span>
                <span className="block text-[0.62rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                  {label}
                </span>
                <span className="block text-sm font-semibold">{value}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-14 sm:px-6 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">About this experience</h2>
          <p className="mt-4 max-w-3xl text-base leading-8 text-muted-foreground">
            {x.overview ?? x.desc}
          </p>
          {x.highlights?.length ? (
            <>
              <h2 className="mt-10 text-2xl font-bold">Highlights</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {x.highlights.map((h) => (
                  <span
                    key={h}
                    className="rounded-full border border-brand/20 bg-brand-soft px-3.5 py-1.5 text-sm font-medium text-link"
                  >
                    {h}
                  </span>
                ))}
              </div>
            </>
          ) : null}
          {x.included?.length ? (
            <>
              <h2 className="mt-10 text-2xl font-bold">What’s included</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {x.included.map((i) => (
                  <li key={i} className="flex gap-2.5">
                    <Check className="size-4 shrink-0 text-link" />
                    {i}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {x.goodToKnow ? (
            <div className="mt-10 rounded-[1.25rem] border border-border bg-muted p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <Info className="size-5 text-link" /> Good to know
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{x.goodToKnow}</p>
            </div>
          ) : null}
        </div>

        <aside className="h-fit lg:sticky lg:top-24">
          <div className="rounded-[1.5rem] border border-border bg-card p-6 shadow-elegant">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Price
            </p>
            <p className="mt-1 font-display text-4xl font-bold">
              {formatINR(x.price)}{" "}
              <span className="text-sm font-medium text-muted-foreground">{x.unit}</span>
            </p>
            <div className="my-5 h-px bg-border" />
            <p className="text-sm text-muted-foreground">
              Add it to your trip, or message us to check dates.
            </p>
            <div className="mt-5 grid gap-2.5">
              <button onClick={add} className="btn-brand w-full px-5 py-3">
                {added ? (
                  <>
                    <Check className="size-4" /> Added
                  </>
                ) : (
                  <>
                    <Plus className="size-4" /> Add to trip
                  </>
                )}
              </button>
              {wa && (
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-whatsapp w-full px-5 py-3"
                >
                  <WhatsAppIcon /> Enquire on WhatsApp
                </a>
              )}
              {tel && (
                <a href={tel} className="btn-ghost-pill w-full px-5 py-3">
                  <Phone className="size-4" /> Call {contact.phone}
                </a>
              )}
            </div>
          </div>
        </aside>
      </section>

      {related.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-6">
          <p className="eyebrow">You may also like</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {related.map((r) => (
              <Link
                key={r.id}
                to="/experiences/$slug"
                params={{ slug: experienceSlug(r) }}
                className="group overflow-hidden rounded-[1.25rem] border border-border bg-card shadow-soft"
              >
                <img
                  src={resolveImage(r.image)}
                  alt={r.name}
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="p-5">
                  <p className="font-bold group-hover:text-link">{r.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatINR(r.price)} {r.unit}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Footer />
      <FloatingWhatsApp />
    </main>
  );
}
