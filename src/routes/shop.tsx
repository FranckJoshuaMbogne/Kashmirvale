import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { BadgeCheck, Gift, MapPin, ShoppingBag } from "lucide-react";

import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { Reveal } from "@/components/Reveal";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { ProductCard } from "@/components/ProductCard";
import { isVisible, products } from "@/lib/products";
import { useProducts } from "@/lib/site-content";
import { breadcrumbJsonLd, shopListJsonLd } from "@/lib/product-seo";
import { absoluteUrl } from "@/lib/seo";

const title = "Buy Kashmiri Pashmina, Saffron, Carpets & Handicrafts Online | KashmirVale";
const description =
  "Shop authentic Kashmiri crafts online — pure pashmina shawls, Mongra saffron from Pampore, hand-knotted silk carpets, papier-mâché and carved walnut wood. Handmade in Kashmir.";

export const Route = createFileRoute("/shop")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: absoluteUrl("/shop") },
      { property: "og:image", content: absoluteUrl(products[0].image) },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { "script:ld+json": shopListJsonLd(products) },
      {
        "script:ld+json": breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Shop", path: "/shop" },
        ]),
      },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/shop") }],
  }),
  component: Shop,
});

function Shop() {
  const [category, setCategory] = useState("All");
  const { data: all } = useProducts();
  const shown = all.filter(isVisible);
  const productCategories = ["All", ...Array.from(new Set(shown.map((p) => p.category)))];
  const visible = category === "All" ? shown : shown.filter((p) => p.category === category);

  return (
    <main className="overflow-x-hidden">
      <Navbar />

      <section className="bg-gradient-deep pb-14 pt-32 text-white">
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <Reveal>
            <nav aria-label="Breadcrumb" className="text-sm text-white/70">
              <Link to="/" className="hover:text-white">
                Home
              </Link>{" "}
              <span className="mx-1.5">/</span> <span className="text-white">Shop</span>
            </nav>
            <p className="mt-6 inline-flex items-center gap-2 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-saffron">
              <ShoppingBag className="size-4" /> The Kashmir shop
            </p>
            <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-[1.05] sm:text-5xl">
              Kashmiri pashmina, saffron &{" "}
              <span className="font-[family-name:var(--font-italic)] font-semibold italic text-saffron">
                handicrafts
              </span>
            </h1>
            <p className="mt-4 max-w-2xl text-white/80">
              Handmade by artisans in Srinagar and Pampore. Order online for delivery, or add pieces
              to your trip and collect them beautifully packed when you arrive.
            </p>
            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85">
              <li className="flex items-center gap-2">
                <BadgeCheck className="size-4 text-saffron" /> Sourced from Kashmiri artisans
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="size-4 text-saffron" /> Made in Kashmir, India
              </li>
              <li className="flex items-center gap-2">
                <Gift className="size-4 text-saffron" /> Gift-ready packing
              </li>
            </ul>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-6">
        <div role="group" aria-label="Filter products" className="flex gap-2 overflow-x-auto pb-1">
          {productCategories.map((c) => (
            <button
              key={c}
              type="button"
              data-active={category === c}
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className="chip"
            >
              {c}
            </button>
          ))}
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((p, i) => (
            <ProductCard key={p.id} p={p} index={i} />
          ))}
        </div>
      </section>

      <Footer />
      <FloatingWhatsApp />
    </main>
  );
}
