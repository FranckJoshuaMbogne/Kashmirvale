import {
  defaultDestinations,
  defaultExperiences,
  type Destination,
  type Experience,
} from "@/lib/catalog";
import { products } from "@/lib/products";
import { defaultPackages, contentKeys, type TravelPackage } from "@/lib/site-content";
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
  const [dests, exps, pkgs, shopRows] = await Promise.all([
    getConfig(contentKeys.destinations),
    getConfig(contentKeys.experiences),
    getConfig(contentKeys.packages),
    db().from("shop_items").select("id,name,tagline,price,active"),
  ]);

  const map = new Map<string, PricedItem>();
  for (const d of arr<Destination>(dests, defaultDestinations)) {
    map.set(`dest-${d.slug}`, {
      id: `dest-${d.slug}`,
      name: `${d.name} — guided excursion`,
      kind: "destination",
      unitPrice: d.price,
      unit: "per day",
      description: d.desc,
    });
  }
  for (const e of arr<Experience>(exps, defaultExperiences)) {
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
  for (const p of products) {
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
