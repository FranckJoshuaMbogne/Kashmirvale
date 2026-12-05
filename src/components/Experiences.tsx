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

import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/products";
import { useCart } from "@/lib/cart";
import { useExperiences, useSectionStyles } from "@/lib/site-content";
import { Reveal } from "./Reveal";
import { SectionHeading } from "@/components/brand/SectionHeading";

const iconMap = {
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
                <article className="flex h-full flex-col rounded-[1.25rem] border border-border bg-card p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-elegant">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex size-11 items-center justify-center rounded-full bg-brand-soft text-link">
                      <Icon className="size-5" />
                    </div>
                    <span className="tag">{item.badge}</span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold leading-snug">{item.name}</h3>
                  <p className="mt-2 flex-1 text-sm text-muted-foreground">{item.desc}</p>
                  <div className="mt-5 flex items-end justify-between gap-3 border-t border-border pt-4">
                    <p className="font-display text-lg font-bold">
                      {formatINR(item.price)}
                      <span className="ml-1 text-xs font-normal text-muted-foreground">
                        {item.unit}
                      </span>
                    </p>
                    <Button
                      onClick={() => addItem({ id: item.id, name: item.name, price: item.price })}
                      aria-label={`Add ${item.name} to cart`}
                      size="sm"
                      className="btn-brand h-auto bg-brand px-4 py-2 text-white hover:bg-brand"
                    >
                      Add +
                    </Button>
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
