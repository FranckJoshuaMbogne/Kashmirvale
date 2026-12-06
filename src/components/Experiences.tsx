import { useState } from "react";
import {
  Camera,
  Crown,
  Flame,
  Mountain,
  Ship,
  Snowflake,
  Sparkles,
  UtensilsCrossed,
  Wrench,
} from "lucide-react";

import { Link } from "@tanstack/react-router";
import { ArrowRight, Plus } from "lucide-react";

import { experienceSlug, resolveImage } from "@/lib/catalog";
import { formatINR } from "@/lib/products";
import { useCart } from "@/lib/cart";
import { useExperiences, useSectionStyles } from "@/lib/site-content";
import { Reveal } from "./Reveal";
import { SectionHeading } from "@/components/brand/SectionHeading";

export const iconMap = {
  ship: Ship,
  snow: Snowflake,
  food: UtensilsCrossed,
  crown: Crown,
  flame: Flame,
  sparkle: Sparkles,
  craft: Wrench,
  mountain: Mountain,
  camera: Camera,
};
const experienceFilters = ["All experiences", "Adventure", "Food & craft", "Slow travel"];

export function Experiences() {
  const { addItem } = useCart();
  const { data: experiences } = useExperiences();
  const { data: styles } = useSectionStyles();
  const [activeFilter, setActiveFilter] = useState("All experiences");
  const visible =
    activeFilter === "All experiences"
      ? experiences
      : experiences.filter((item) => item.category === activeFilter);

  return (
    <section id="experiences" className="scroll-mt-24 bg-muted py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6">
        <Reveal>
          <SectionHeading
            eyebrow="Add the magic"
            title={styles.experiences_title}
            aside={
              <div
                role="group"
                aria-label="Filter experiences"
                className="flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:justify-end"
              >
                {experienceFilters.map((filter) => (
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
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((item, i) => {
            const Icon = iconMap[item.icon as keyof typeof iconMap] ?? Sparkles;
            return (
              <Reveal key={item.id} delay={i % 4}>
                <article className="group flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-border bg-card shadow-soft transition-shadow duration-300 hover:shadow-elegant">
                  <Link
                    to="/experiences/$slug"
                    params={{ slug: experienceSlug(item) }}
                    className="relative block aspect-[4/3] overflow-hidden"
                  >
                    <img
                      src={resolveImage(item.image)}
                      alt={item.name}
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    <span className="absolute left-3 top-3 flex size-9 items-center justify-center rounded-full bg-white/90 text-brand">
                      <Icon className="size-4" />
                    </span>
                    <span className="absolute right-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-md">
                      {item.badge}
                    </span>
                  </Link>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-bold leading-snug">
                      <Link
                        to="/experiences/$slug"
                        params={{ slug: experienceSlug(item) }}
                        className="hover:text-link"
                      >
                        {item.name}
                      </Link>
                    </h3>
                    <p className="mt-2 flex-1 text-sm text-muted-foreground">{item.desc}</p>
                    <div className="mt-5 flex items-end justify-between gap-2 border-t border-border pt-4">
                      <p className="whitespace-nowrap font-display text-lg font-bold">
                        {formatINR(item.price)}
                        <span className="ml-1 whitespace-nowrap text-xs font-normal text-muted-foreground">
                          {item.unit}
                        </span>
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            addItem({ id: item.id, name: item.name, price: item.price })
                          }
                          aria-label={`Add ${item.name} to cart`}
                          className="flex size-9 items-center justify-center rounded-full border border-border hover:bg-muted"
                        >
                          <Plus className="size-4" />
                        </button>
                        <Link
                          to="/experiences/$slug"
                          params={{ slug: experienceSlug(item) }}
                          className="btn-brand px-3.5 py-2 text-sm"
                        >
                          Details <ArrowRight className="size-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
