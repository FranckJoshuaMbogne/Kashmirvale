import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Check, Plus } from "lucide-react";

import { destinationFilters, regionOf, resolveImage, type Destination } from "@/lib/catalog";
import { formatINR } from "@/lib/products";
import { useCart } from "@/lib/cart";
import { useDestinations, useSectionStyles } from "@/lib/site-content";
import { SectionHeading } from "@/components/brand/SectionHeading";
import { Reveal } from "./Reveal";

export function TripCard({ d, index = 0 }: { d: Destination; index?: number }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const image = resolveImage(d.image);
  const [tagHead, ...rest] = d.tag.split("·").map((s) => s.trim());
  const label = d.location ?? (rest.length ? tagHead : d.filter);
  const unit = d.priceUnit ?? "/ day";

  function add() {
    addItem({
      id: `dest-${d.slug}`,
      name:
        regionOf(d) === "Kashmir"
          ? `${d.name} — guided excursion`
          : `${d.name} trip (${d.duration})`,
      price: d.price,
      image,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  }

  return (
    <Reveal delay={index % 3}>
      <article className="group flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-border bg-card shadow-soft transition-shadow duration-300 hover:shadow-elegant">
        <Link
          to="/destinations/$slug"
          params={{ slug: d.slug }}
          className="relative block aspect-[4/3] overflow-hidden"
        >
          <img
            src={image}
            alt={`${d.name}, ${d.location ?? "Kashmir"}`}
            loading="lazy"
            width={1280}
            height={960}
            className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white">
            <div className="min-w-0">
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-white/80">
                {label}
              </p>
              <h3 className="mt-0.5 truncate font-display text-xl font-bold">{d.name}</h3>
            </div>
            <span className="shrink-0 rounded-full bg-black/45 px-3 py-1 text-[0.62rem] font-bold uppercase tracking-[0.14em] backdrop-blur-md">
              {d.duration}
            </span>
          </div>
        </Link>
        <div className="flex flex-1 flex-col p-5">
          <p className="text-sm leading-relaxed text-muted-foreground">{d.desc}</p>
          <div className="mb-5 mt-4 flex flex-wrap gap-1.5">
            {d.highlights.slice(0, 3).map((h) => (
              <span key={h} className="tag">
                {h}
              </span>
            ))}
          </div>
          <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-4">
            <div>
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                {d.price > 0 ? "Starts from" : "Pricing"}
              </p>
              <p className="font-display text-lg font-bold">
                {d.price > 0 ? (
                  <>
                    {formatINR(d.price)}{" "}
                    <span className="text-xs font-medium text-muted-foreground">{unit}</span>
                  </>
                ) : (
                  "Ask us"
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {d.price > 0 && (
                <button
                  onClick={add}
                  aria-label={`Add ${d.name} excursion to cart`}
                  className="flex size-9 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:bg-muted"
                >
                  {added ? <Check className="size-4 text-link" /> : <Plus className="size-4" />}
                </button>
              )}
              <Link
                to="/destinations/$slug"
                params={{ slug: d.slug }}
                className="btn-brand px-4 py-2 text-sm"
              >
                Details <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

export function Destinations() {
  const [activeFilter, setActiveFilter] = useState("All places");
  const { data: destinations } = useDestinations();
  const { data: styles } = useSectionStyles();
  const kashmir = destinations.filter((d) => regionOf(d) === "Kashmir");
  const visible =
    activeFilter === "All places" ? kashmir : kashmir.filter((d) => d.filter === activeFilter);

  return (
    <section
      id="destinations"
      className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 sm:px-6 sm:py-24"
    >
      <Reveal>
        <SectionHeading
          eyebrow="Where to wander"
          title={styles.destinations_title}
          subtitle={styles.destinations_subtitle}
          aside={
            <div
              role="group"
              aria-label="Filter destinations"
              className="flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:justify-end"
            >
              {destinationFilters.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  data-active={activeFilter === filter}
                  aria-pressed={activeFilter === filter}
                  onClick={() => setActiveFilter(filter)}
                  className="chip"
                >
                  {filter}
                </button>
              ))}
            </div>
          }
        />
      </Reveal>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((d, i) => (
          <TripCard key={d.slug} d={d} index={i} />
        ))}
      </div>
    </section>
  );
}
