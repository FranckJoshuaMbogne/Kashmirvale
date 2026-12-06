import {
  defaultDestinations,
  defaultExperiences,
  type Destination,
  type Experience,
} from "@/lib/catalog";
import { isVisible, mergeProducts } from "@/lib/products";
import { defaultPackages, contentKeys, mergeByKey, type TravelPackage } from "@/lib/site-content";
import { db, getConfig } from "./db.server";

export type PricedItem = {
  id: string;
  name: string;
  kind: "destination" | "experience" | "package" | "shop";
  unitPrice: number;
  unit?: string;
  description?: string;
  shopItemId?: string;
};

const arr = <T>(v: unknown, fallback: T[]) =>
  Array.isArray(v) && v.length ? (v as T[]) : fallback;

/**
 * The single, server-side source of truth for what can be bought and at what price.
 * Cart ids use the same scheme as the site: dest-<slug>, trip-<package id>, exp-…, shop slug or shop_items uuid.
 */
export async function loadCatalog(): Promise<Map<string, PricedItem>> {
  const [dests, exps, pkgs, shopRows, storedProducts] = await Promise.all([
    getConfig(contentKeys.destinations),
    getConfig(contentKeys.experiences),
    getConfig(contentKeys.packages),
    db().from("shop_items").select("id,name,tagline,price,active"),
    getConfig(contentKeys.products),
  ]);

  const map = new Map<string, PricedItem>();
  // Merge so built-in trips added in later releases stay purchasable even after an admin saved the list.
  for (const d of mergeByKey<Destination>(defaultDestinations, (x) => x.slug)(dests)) {
    if (!(d.price > 0)) continue; // "Ask us" trips are quote-only
    map.set(`dest-${d.slug}`, {
      id: `dest-${d.slug}`,
      name:
        (d.region ?? "Kashmir") === "Kashmir"
          ? `${d.name} — guided excursion`
          : `${d.name} trip (${d.duration})`,
      kind: "destination",
      unitPrice: d.price,
      unit: (d.priceUnit ?? "/ day").replace("/", "per").trim(),
      description: d.desc,
    });
  }
  for (const e of mergeByKey<Experience>(defaultExperiences, (x) => x.id)(exps)) {
    map.set(e.id, {
      id: e.id,
      name: e.name,
      kind: "experience",
      unitPrice: e.price,
      unit: e.unit,
      description: e.desc,
    });
  }
  for (const p of arr<TravelPackage>(pkgs, defaultPackages)) {
    map.set(`trip-${p.id}`, {
      id: `trip-${p.id}`,
      name: `${p.name} (${p.unit})`,
      kind: "package",
      unitPrice: p.price,
      unit: p.unit,
      description: p.features.join(", "),
    });
  }
  for (const p of mergeProducts(storedProducts).filter(isVisible)) {
    map.set(p.id, {
      id: p.id,
      name: p.name,
      kind: "shop",
      unitPrice: p.price,
      description: p.tagline,
    });
  }
  for (const s of (shopRows.data ?? []) as {
    id: string;
    name: string;
    tagline: string | null;
    price: number;
    active: boolean;
  }[]) {
    if (!s.active) continue;
    map.set(s.id, {
      id: s.id,
      name: s.name,
      kind: "shop",
      unitPrice: s.price,
      description: s.tagline ?? undefined,
      shopItemId: s.id,
    });
  }
  return map;
}

/** Compact catalogue text the AI can recommend from (ids + prices only, no invented items). */
export function catalogForPrompt(map: Map<string, PricedItem>) {
  const lines = [...map.values()].map(
    (i) =>
      `- [${i.id}] (${i.kind}) ${i.name} — ₹${i.unitPrice.toLocaleString("en-IN")}${i.unit ? " " + i.unit : ""}${i.description ? ": " + i.description.slice(0, 110) : ""}`,
  );
  return lines.join("\n");
}
