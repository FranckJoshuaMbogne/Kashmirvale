import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, MapPin, Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { Reveal } from "@/components/Reveal";
import { useCart } from "@/lib/cart";
import { defaultDestinations, resolveImage } from "@/lib/catalog";
import { useDestinations } from "@/lib/site-content";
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
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const destination = destinations.find((item) => item.slug === slug);

  if (!destination) {
    return (
      <main className="min-h-screen bg-background">
        <Navbar solid />
        <section className="mx-auto max-w-3xl px-6 pb-24 pt-36 text-center">
          <h1 className="text-3xl font-bold">We couldn’t find that place</h1>
          <p className="mt-3 text-muted-foreground">Choose another Kashmir destination to explore.</p>
          <Button asChild className="mt-6">
            <Link to="/" hash="destinations">Browse destinations</Link>
          </Button>
        </section>
        <Footer />
      </main>
    );
  }

  const image = resolveImage(destination.image);

  function addExcursion() {
    if (!destination) return;
    addItem({
      id: `dest-${destination.slug}`,
      name: `${destination.name} — guided excursion`,
      price: destination.price,
      image,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  }

  return (
    <main className="overflow-x-hidden bg-background">
      <Navbar solid />
      <section className="relative min-h-[34rem] overflow-hidden pt-24 text-white">
        <img
          src={image}
          alt={`${destination.name}, Kashmir`}
          width={1600}
          height={1000}
          fetchPriority="high"
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/90 via-foreground/30 to-foreground/10" />
        <div className="relative mx-auto flex min-h-[34rem] max-w-7xl flex-col justify-end px-6 pb-12 pt-20">
          <Link to="/" hash="destinations" className="mb-8 inline-flex w-fit items-center gap-2 text-sm font-semibold text-white/90 hover:text-white">
            <ArrowLeft className="size-4" /> All destinations
          </Link>
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full bg-background/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              <MapPin className="size-3.5" /> {destination.tag}
            </span>
            <h1 className="mt-4 max-w-3xl text-4xl font-bold sm:text-6xl">{destination.name}</h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">{destination.desc}</p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Button onClick={addExcursion} size="lg" className="bg-background text-foreground hover:bg-background/90">
                {added ? <><Check /> Added to trip</> : <><Plus /> Add excursion · {formatINR(destination.price)}</>}
              </Button>
              <span className="text-sm text-white/85">{destination.duration} · Best: {destination.bestSeason}</span>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-16 lg:grid-cols-[1.25fr_0.75fr] lg:py-20">
        <div>
          <Reveal>
            <p className="font-display text-sm font-semibold uppercase tracking-widest text-primary">A closer look</p>
            <h2 className="mt-3 text-3xl font-bold">A day in {destination.name}</h2>
            <p className="mt-5 max-w-3xl text-base leading-8 text-muted-foreground">{destination.overview}</p>
          </Reveal>
          <Reveal delay={1}>
            <h2 className="mt-10 text-2xl font-bold">Highlights</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {destination.highlights.map((highlight) => (
                <li key={highlight} className="flex items-start gap-3 border-b border-border py-3 text-sm">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" /> {highlight}
                </li>
              ))}
            </ul>
          </Reveal>
          <p className="mt-10 border-l-2 border-gold pl-4 text-sm leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground">Local note:</span> {destination.goodToKnow}
          </p>
        </div>

        <aside className="h-fit border-t border-border pt-6 lg:sticky lg:top-28">
          <p className="font-display text-sm font-semibold uppercase tracking-widest text-primary">Your excursion</p>
          <p className="mt-3 text-3xl font-bold">{formatINR(destination.price)} <span className="text-sm font-normal text-muted-foreground">/ day</span></p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{destination.duration} · Best season: {destination.bestSeason}</p>
          <h3 className="mt-7 text-sm font-bold uppercase tracking-wide">Included</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {destination.included.map((item) => <li key={item} className="flex gap-2"><Check className="size-4 shrink-0 text-primary" />{item}</li>)}
          </ul>
          <h3 className="mt-6 text-sm font-bold uppercase tracking-wide">Not included</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {destination.notIncluded.map((item) => <li key={item}>· {item}</li>)}
          </ul>
          <Button onClick={addExcursion} className="mt-7 w-full">
            {added ? "Added to trip" : "Add excursion to trip"}
          </Button>
        </aside>
      </section>
      <Footer />
    </main>
  );
}