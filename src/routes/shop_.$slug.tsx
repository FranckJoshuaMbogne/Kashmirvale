import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  Truck,
} from "lucide-react";

import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { WhatsAppIcon } from "@/components/brand/SectionHeading";
import { useCart } from "@/lib/cart";
import { whatsappLink } from "@/lib/contact";
import { formatINR, isVisible, SHOP_BRAND } from "@/lib/products";
import { breadcrumbJsonLd, productJsonLd } from "@/lib/product-seo";
import { absoluteUrl, shopPolicy } from "@/lib/seo";
import { fetchProducts, useContact } from "@/lib/site-content";
import { ProductCard } from "@/components/ProductCard";

export const Route = createFileRoute("/shop_/$slug")({
  loader: async ({ params }) => {
    const all = await fetchProducts();
    const product = all.find((p) => p.id === params.slug && isVisible(p));
    if (!product) throw notFound();
    return { product, products: all.filter(isVisible) };
  },
  head: ({ loaderData }) => {
    const p = loaderData?.product;
    if (!p)
      return {
        meta: [
          { title: "Product not found | KashmirVale" },
          { name: "robots", content: "noindex" },
        ],
      };
    const url = absoluteUrl(`/shop/${p.id}`);
    const title = `${p.name} — Handmade in Kashmir | ${SHOP_BRAND}`;
    const description = `${p.description.slice(0, 150).replace(/\s+\S*$/, "")}… ${formatINR(p.price)}.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:type", content: "product" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:image", content: absoluteUrl(p.image) },
        { property: "og:image:alt", content: p.name },
        { property: "product:price:amount", content: String(p.price) },
        { property: "product:price:currency", content: "INR" },
        {
          property: "product:availability",
          content: p.availability === "in_stock" ? "in stock" : p.availability,
        },
        { property: "product:condition", content: "new" },
        { property: "product:brand", content: SHOP_BRAND },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { "script:ld+json": productJsonLd(p) },
        {
          "script:ld+json": breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Shop", path: "/shop" },
            { name: p.name, path: `/shop/${p.id}` },
          ]),
        },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  notFoundComponent: ProductNotFound,
  component: ProductPage,
});

function ProductNotFound() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <section className="mx-auto max-w-3xl px-6 pb-24 pt-40 text-center">
        <h1 className="text-3xl font-bold">We couldn’t find that product</h1>
        <p className="mt-3 text-muted-foreground">
          Browse the rest of our Kashmiri crafts instead.
        </p>
        <Link to="/shop" className="btn-brand mt-6 px-6 py-3">
          Back to the shop
        </Link>
      </section>
      <Footer />
    </main>
  );
}

function ProductPage() {
  const { product: p, products } = Route.useLoaderData();
  const { addItem } = useCart();
  const { data: contact } = useContact();
  const [added, setAdded] = useState(false);
  const wa = whatsappLink(
    contact,
    `Hi KashmirVale! I'm interested in the ${p.name} (${formatINR(p.price)}). Is it available?`,
  );
  const related = [
    ...products.filter((x) => x.category === p.category && x.id !== p.id),
    ...products.filter((x) => x.category !== p.category),
  ].slice(0, 3);

  function add() {
    addItem({ id: p.id, name: p.name, price: p.price, image: p.image });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  }

  const shippingText =
    shopPolicy.shippingFeeIndia == null
      ? "Shipping cost and delivery time are shown at checkout."
      : `${shopPolicy.shippingFeeIndia === 0 ? "Free shipping" : `Shipping ${formatINR(shopPolicy.shippingFeeIndia)}`} across India${
          shopPolicy.transitDays
            ? ` · delivered in ${shopPolicy.transitDays[0]}–${shopPolicy.transitDays[1]} business days`
            : ""
        }.`;
  const returnText =
    shopPolicy.returnDays == null
      ? "Questions about returns? Message us before ordering."
      : shopPolicy.returnDays > 0
        ? `${shopPolicy.returnDays}-day returns on unused items.`
        : "This item can’t be returned.";

  return (
    <main className="overflow-x-hidden bg-background">
      <Navbar />

      <div className="mx-auto max-w-7xl px-5 pt-28 sm:px-6">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground"
        >
          <Link to="/" className="hover:text-foreground">
            Home
          </Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-foreground">
            Shop
          </Link>
          <span>/</span>
          <span className="text-foreground">{p.name}</span>
        </nav>
      </div>

      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-8 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:py-10">
        <div className="relative overflow-hidden rounded-[1.5rem] border border-border bg-muted">
          <img
            src={p.image}
            alt={`${p.name} — ${p.material}, handmade in Kashmir`}
            width={1024}
            height={1024}
            fetchPriority="high"
            className="aspect-square size-full object-cover"
          />
          <span className="absolute left-4 top-4 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold backdrop-blur">
            {p.category}
          </span>
        </div>

        <div>
          <p className="eyebrow">Handmade in Kashmir</p>
          <h1 className="mt-4 text-4xl font-bold leading-[1.05] sm:text-5xl">{p.name}</h1>
          <p className="mt-3 text-lg text-muted-foreground">{p.tagline}</p>

          <p className="mt-6 font-display text-4xl font-bold">{formatINR(p.price)}</p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[oklch(0.55_0.15_150)]">
            <Check className="size-4" />{" "}
            {p.availability === "in_stock"
              ? "In stock"
              : p.availability === "preorder"
                ? "Pre-order"
                : "Out of stock"}
          </p>

          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <button
              onClick={add}
              disabled={p.availability === "out_of_stock"}
              className="btn-brand px-6 py-3.5 disabled:opacity-50"
            >
              {added ? (
                <>
                  <Check className="size-4" /> Added to cart
                </>
              ) : (
                <>
                  <Plus className="size-4" /> Add to cart
                </>
              )}
            </button>
            {wa ? (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp px-6 py-3.5"
              >
                <WhatsAppIcon /> Ask on WhatsApp
              </a>
            ) : (
              <Link to="/shop" className="btn-ghost-pill px-6 py-3.5">
                <ArrowLeft className="size-4" /> All products
              </Link>
            )}
          </div>

          <div className="mt-8">
            <h2 className="text-lg font-bold">About this piece</h2>
            <p className="mt-3 leading-7 text-muted-foreground">{p.description}</p>
            <ul className="mt-4 space-y-2 text-sm">
              {p.details.map((d) => (
                <li key={d} className="flex gap-2.5">
                  <Check className="size-4 shrink-0 text-link" /> {d}
                </li>
              ))}
            </ul>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-4 rounded-[1.25rem] border border-border bg-muted p-5 text-sm">
            <div>
              <dt className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                Material
              </dt>
              <dd className="mt-1 font-semibold">{p.material}</dd>
            </div>
            <div>
              <dt className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                Origin
              </dt>
              <dd className="mt-1 flex items-center gap-1 font-semibold">
                <MapPin className="size-3.5 text-link" /> Kashmir, India
              </dd>
            </div>
            <div>
              <dt className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                Brand
              </dt>
              <dd className="mt-1 font-semibold">{SHOP_BRAND}</dd>
            </div>
            <div>
              <dt className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                Item code
              </dt>
              <dd className="mt-1 font-semibold uppercase">{p.id}</dd>
            </div>
          </dl>

          <ul className="mt-6 space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-3">
              <Truck className="size-5 shrink-0 text-link" /> {shippingText}
            </li>
            <li className="flex gap-3">
              <Package className="size-5 shrink-0 text-link" /> Travelling to Kashmir? Add it to
              your trip and collect it, gift-packed, on arrival.
            </li>
            <li className="flex gap-3">
              <RotateCcw className="size-5 shrink-0 text-link" /> {returnText}
            </li>
            <li className="flex gap-3">
              <BadgeCheck className="size-5 shrink-0 text-link" /> Sourced directly from Kashmiri
              artisans.
            </li>
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-6">
        <p className="eyebrow">You may also like</p>
        <h2 className="mt-4 text-3xl font-bold">More from Kashmir</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((r, i) => (
            <ProductCard key={r.id} p={r} index={i} />
          ))}
        </div>
      </section>

      <Footer />
      <FloatingWhatsApp />
    </main>
  );
}
