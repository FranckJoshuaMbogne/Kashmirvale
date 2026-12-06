import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

import {
  defaultDestinations,
  defaultExperiences,
  experienceSlug,
  regions,
  resolveImage,
} from "@/lib/catalog";
import { policies } from "@/lib/policies";
import { isVisible, mergeProducts } from "@/lib/products";
import { getConfig } from "@/lib/server/db.server";
import { absoluteUrl } from "@/lib/seo";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
  images?: { loc: string; title: string }[];
}

const xmlEscape = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const products = mergeProducts(await getConfig("content_products")).filter(isVisible);
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0" },
          {
            path: "/shop",
            changefreq: "weekly",
            priority: "0.9",
            images: products.map((p) => ({ loc: absoluteUrl(p.image), title: p.name })),
          },
          ...products.map((p) => ({
            path: `/shop/${p.id}`,
            changefreq: "weekly" as const,
            priority: "0.8",
            images: [{ loc: absoluteUrl(p.image), title: p.name }],
          })),
          { path: "/trips", changefreq: "weekly", priority: "0.9" },
          ...regions.map((r) => ({
            path: `/trips?region=${r}`,
            changefreq: "weekly" as const,
            priority: "0.7",
          })),
          ...defaultDestinations.map((d) => ({
            path: `/destinations/${d.slug}`,
            changefreq: "monthly" as const,
            priority: "0.8",
            images: [{ loc: absoluteUrl(resolveImage(d.image)), title: d.name }],
          })),
          ...defaultExperiences.map((x) => ({
            path: `/experiences/${experienceSlug(x)}`,
            changefreq: "monthly" as const,
            priority: "0.7",
          })),
          ...policies.map((p) => ({
            path: `/policies/${p.slug}`,
            changefreq: "yearly" as const,
            priority: "0.3",
          })),
        ];

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${xmlEscape(absoluteUrl(e.path))}</loc>`,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            ...(e.images ?? []).map(
              (img) =>
                `    <image:image><image:loc>${xmlEscape(img.loc)}</image:loc><image:title>${xmlEscape(img.title)}</image:title></image:image>`,
            ),
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
