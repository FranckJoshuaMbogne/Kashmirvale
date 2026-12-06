import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  Info,
  MapPin,
  Phone,
  Plus,
  Star,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { Reveal } from "@/components/Reveal";
import { TripCard } from "@/components/Destinations";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { WhatsAppIcon } from "@/components/brand/SectionHeading";
import { useCart } from "@/lib/cart";
import { defaultDestinations, regionOf, resolveImage } from "@/lib/catalog";
import { telLink, whatsappLink } from "@/lib/contact";
import { useContact, useDestinations } from "@/lib/site-content";
import { formatINR } from "@/lib/products";

export const Route = createFileRoute("/destinations/$slug")({
  head: ({ params }) => {
    const destination = defaultDestinations.find((item) => item.slug === params.slug);
    const title = destination
      ? `${destination.name} Tours & Travel Guide | KashmirVale`
      : "Kashmir Destination Guide | KashmirVale";
    const description = destination
      ? `${destination.desc} Discover highlights, the best season to visit, and guided excursion details for ${destination.name}.`
      : "Explore Kashmir destinations, local highlights, and guided day trips with KashmirVale.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: DestinationDetail,
});

function DestinationDetail() {
  const { slug } = Route.useParams();
  const { data: destinations } = useDestinations();
  const { data: contact } = useContact();
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const destination = destinations.find((item) => item.slug === slug);

  if (!destination) {
    return (
      <main className="min-h-screen bg-background">
        <Navbar />
        <section className="mx-auto max-w-3xl px-6 pb-24 pt-40 text-center">
          <h1 className="text-3xl font-bold">We couldn’t find that place</h1>
          <p className="mt-3 text-muted-foreground">
            Choose another Kashmir destination to explore.
          </p>
          <Button
            asChild
            className="btn-brand mt-6 h-auto bg-brand px-6 py-3 text-white hover:bg-brand"
          >
            <Link to="/" hash="destinations">
              Browse destinations
            </Link>
          </Button>
        </section>
        <Footer />
      </main>
    );
  }

  const image = resolveImage(destination.image);
  const wa = whatsappLink(
    contact,
    `Hi KashmirVale! I'd like to plan a ${destination.name} trip. Can you share dates and pricing?`,
  );
  const tel = telLink(contact);
  const region = regionOf(destination);
  const isKashmir = region === "Kashmir";
  const unit = destination.priceUnit ?? "/ day";
  const hasPrice = destination.price > 0;
  const related = destinations
    .filter(
      (d) =>
        d.slug !== destination.slug &&
        (isKashmir ? d.filter === destination.filter : regionOf(d) === region),
    )
    .slice(0, 3);

  function addExcursion() {
    if (!destination) return;
    addItem({
      id: `dest-${destination.slug}`,
      name: isKashmir
        ? `${destination.name} — guided excursion`
        : `${destination.name} trip (${destination.duration})`,
      price: destination.price,
      image,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  }

  const facts = [
    { icon: Clock, label: "Duration", value: destination.duration },
    { icon: CalendarDays, label: "Best time", value: destination.bestSeason },
    {
      icon: Users,
      label: "Ideal for",
      value:
        destination.idealFor ??
        (destination.filter === "Adventure" ? "Active travellers" : "Couples, families & groups"),
    },
    {
      icon: Star,
      label: "Category",
      value: isKashmir ? destination.filter : (destination.themes ?? [region]).join(" · "),
    },
  ];

  return (
    <main className="overflow-x-hidden bg-background">
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[30rem] overflow-hidden pt-[4.5rem] text-white sm:min-h-[34rem]">
        <img
          src={image}
          alt={`${destination.name}, ${destination.location ?? "Kashmir"}`}
          width={1600}
          height={1000}
          fetchPriority="high"
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[oklch(0.17_0.07_290/0.92)] via-[oklch(0.17_0.07_290/0.35)] to-[oklch(0.17_0.07_290/0.15)]" />
        <div className="relative mx-auto flex min-h-[25.5rem] max-w-7xl flex-col justify-end px-5 pb-10 pt-10 sm:min-h-[29.5rem] sm:px-6">
          <Link
            to="/"
            hash="destinations"
            className="mb-auto inline-flex w-fit items-center gap-2 rounded-full bg-black/30 px-4 py-2 text-sm font-semibold backdrop-blur-sm hover:bg-black/40"
          >
            <ArrowLeft className="size-4" /> All destinations
          </Link>
          <Reveal>
            <span className="inline-flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-white/85">
              <MapPin className="size-3.5 text-saffron" /> {destination.location ?? destination.tag}
            </span>
            <h1 className="mt-2 text-5xl font-extrabold tracking-[-0.03em] sm:text-7xl">
              {destination.name}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">
              {destination.desc}
            </p>
          </Reveal>
        </div>
      </section>

      {/* Facts bar */}
      <section className="border-b border-border bg-muted">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-5 py-5 sm:px-6 lg:grid-cols-4">
          {facts.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card text-link">
                <Icon className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[0.62rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                  {label}
                </span>
                <span className="block text-sm font-semibold">{value}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-14 sm:px-6 lg:grid-cols-[1fr_22rem] lg:py-16">
        <div className="min-w-0">
          <Reveal>
            <h2 className="text-2xl font-bold">About this trip</h2>
            <p className="mt-4 max-w-3xl text-base leading-8 text-muted-foreground">
              {destination.overview}
            </p>
          </Reveal>

          <Reveal delay={1}>
            <h2 className="mt-10 text-2xl font-bold">Highlights</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {destination.highlights.map((h) => (
                <span
                  key={h}
                  className="rounded-full border border-brand/20 bg-brand-soft px-3.5 py-1.5 text-sm font-medium text-link"
                >
                  {h}
                </span>
              ))}
            </div>
          </Reveal>

          <Reveal delay={1}>
            {destination.itinerary?.length ? (
              <>
                <h2 className="mt-10 text-2xl font-bold">Itinerary, day by day</h2>
                <ol className="mt-4 divide-y divide-border">
                  {destination.itinerary.map((day, i) => (
                    <li key={`${day.title}-${i}`} className="flex gap-5 py-4">
                      <StopNumber n={i + 1} label="Day" />
                      <div>
                        <p className="font-semibold">{day.title}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{day.desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <>
                <h2 className="mt-10 text-2xl font-bold">Your day, stop by stop</h2>
                <ol className="mt-4 divide-y divide-border">
                  <li className="flex gap-5 py-4">
                    <StopNumber n={1} />
                    <div>
                      <p className="font-semibold">Pick-up in Srinagar</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Your driver and guide meet you at your hotel or houseboat.
                      </p>
                    </div>
                  </li>
                  {destination.highlights.map((h, i) => (
                    <li key={h} className="flex gap-5 py-4">
                      <StopNumber n={i + 2} />
                      <div>
                        <p className="font-semibold">{h}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Time to explore at your own pace, with your guide on hand.
                        </p>
                      </div>
                    </li>
                  ))}
                  <li className="flex gap-5 py-4">
                    <StopNumber n={destination.highlights.length + 2} />
                    <div>
                      <p className="font-semibold">Drop-off</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Back to your stay — or extend with an overnight nearby.
                      </p>
                    </div>
                  </li>
                </ol>
              </>
            )}
          </Reveal>

          <Reveal delay={1}>
            <div className="mt-10 grid gap-8 sm:grid-cols-2">
              <div>
                <h3 className="text-xl font-bold">What’s included</h3>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {destination.included.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <Check className="size-4 shrink-0 text-link" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xl font-bold">Not included</h3>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {destination.notIncluded.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <X className="size-4 shrink-0 text-destructive" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>

          <div className="mt-10 rounded-[1.25rem] border border-border bg-muted p-6">
            <h3 className="flex items-center gap-2 text-lg font-bold">
              <Info className="size-5 text-link" /> Good to know
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {destination.goodToKnow}
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              • Timings and routes can change with weather, road and safety conditions — your guide
              will keep you posted.
            </p>
          </div>
        </div>

        {/* Sticky pricing card */}
        <aside className="h-fit lg:sticky lg:top-24">
          <div className="rounded-[1.5rem] border border-border bg-card p-6 shadow-elegant">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              {hasPrice ? "Starts from" : "Pricing"}
            </p>
            <p className="mt-1 font-display text-4xl font-bold">
              {hasPrice ? (
                <>
                  {formatINR(destination.price)}{" "}
                  <span className="text-sm font-medium text-muted-foreground">{unit}</span>
                </>
              ) : (
                "Ask us"
              )}
            </p>
            {hasPrice && !isKashmir && (
              <p className="mt-1 text-xs text-muted-foreground">+ 5% GST</p>
            )}
            <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <CalendarDays className="size-3.5" /> Best: {destination.bestSeason}
            </p>
            <div className="my-5 h-px bg-border" />
            <p className="text-sm text-muted-foreground">Plan your</p>
            <p className="font-display text-2xl font-bold">{destination.name} trip</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Add it to your trip, or message our team to confirm dates and get a custom plan.
            </p>
            <div className="mt-5 grid gap-2.5">
              {!hasPrice && (
                <Link to="/" hash="enquiry" className="btn-brand w-full px-5 py-3">
                  Get a free quote
                </Link>
              )}
              {hasPrice && (
                <button onClick={addExcursion} className="btn-brand w-full px-5 py-3">
                  {added ? (
                    <>
                      <Check className="size-4" /> Added to trip
                    </>
                  ) : (
                    <>
                      <Plus className="size-4" /> Add to trip
                    </>
                  )}
                </button>
              )}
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
        <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-6">
          <p className="eyebrow">You may also like</p>
          <h2 className="mt-4 text-3xl font-bold">More {destination.filter.toLowerCase()}</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((d, i) => (
              <TripCard key={d.slug} d={d} index={i} />
            ))}
          </div>
        </section>
      )}

      {/* Navy CTA band */}
      <section className="bg-brand-deep py-16 text-center text-white">
        <div className="mx-auto max-w-2xl px-5">
          <h2 className="text-3xl font-bold sm:text-4xl">Ready for {destination.name}?</h2>
          <p className="mt-3 text-white/75">
            Tell us your dates and group size — we’ll send a tailored plan and the best price.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {wa ? (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp px-6 py-3"
              >
                <WhatsAppIcon /> Contact us on WhatsApp
              </a>
            ) : (
              <Link to="/" hash="enquiry" className="btn-brand px-6 py-3">
                Get a free quote
              </Link>
            )}
            {tel ? (
              <a
                href={tel}
                className="inline-flex items-center gap-2 rounded-full border border-white/40 px-6 py-3 font-semibold hover:bg-white/10"
              >
                Call {contact.phone}
              </a>
            ) : hasPrice ? (
              <button
                onClick={addExcursion}
                className="inline-flex items-center gap-2 rounded-full border border-white/40 px-6 py-3 font-semibold hover:bg-white/10"
              >
                Add to trip · {formatINR(destination.price)}
              </button>
            ) : (
              <Link
                to="/"
                hash="enquiry"
                className="inline-flex items-center gap-2 rounded-full border border-white/40 px-6 py-3 font-semibold hover:bg-white/10"
              >
                Get a quote
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="pt-16">
        <Footer />
      </div>
      <FloatingWhatsApp />
    </main>
  );
}

function StopNumber({ n, label = "Stop" }: { n: number; label?: string }) {
  return (
    <span className="flex shrink-0 flex-col items-center">
      <span className="text-[0.55rem] font-bold uppercase tracking-[0.16em] text-link">
        {label}
      </span>
      <span className="mt-1 flex size-9 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
        {n}
      </span>
    </span>
  );
}
