import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Check, Plus } from "lucide-react";

import { Reveal } from "@/components/Reveal";
import { useCart } from "@/lib/cart";
import { formatINR, type Product } from "@/lib/products";

export function ProductCard({ p, index = 0 }: { p: Product; index?: number }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  function add() {
    addItem({ id: p.id, name: p.name, price: p.price, image: p.image });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  }
  return (
    <Reveal delay={index % 3}>
      <article className="group flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-border bg-card shadow-soft transition-shadow hover:shadow-elegant">
        <Link
          to="/shop/$slug"
          params={{ slug: p.id }}
          className="relative block aspect-square overflow-hidden bg-muted"
        >
          <img
            src={p.image}
            alt={`${p.name} — ${p.material}, handmade in Kashmir`}
            width={1024}
            height={1024}
            loading="lazy"
            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <span className="absolute left-4 top-4 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-foreground backdrop-blur">
            {p.category}
          </span>
        </Link>
        <div className="flex flex-1 flex-col p-5">
          <h2 className="text-lg font-bold leading-snug">
            <Link to="/shop/$slug" params={{ slug: p.id }} className="hover:text-link">
              {p.name}
            </Link>
          </h2>
          <p className="mb-5 mt-1 text-sm text-muted-foreground">{p.tagline}</p>
          <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-4">
            <div>
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Price
              </p>
              <p className="font-display text-xl font-bold">{formatINR(p.price)}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={add}
                aria-label={`Add ${p.name} to cart`}
                className="flex size-9 items-center justify-center rounded-full border border-border transition-colors hover:bg-muted"
              >
                {added ? <Check className="size-4 text-link" /> : <Plus className="size-4" />}
              </button>
              <Link
                to="/shop/$slug"
                params={{ slug: p.id }}
                className="btn-brand px-4 py-2 text-sm"
              >
                View <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </article>
    </Reveal>
  );
}
