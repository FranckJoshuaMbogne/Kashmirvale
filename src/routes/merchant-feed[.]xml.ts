import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

import { isVisible, mergeProducts, SHOP_BRAND } from "@/lib/products";
import { getConfig } from "@/lib/server/db.server";
import { CURRENCY, SITE_NAME, SITE_URL, absoluteUrl, shopPolicy } from "@/lib/seo";

const xmlEscape = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const availability = {
  in_stock: "in_stock",
  out_of_stock: "out_of_stock",
  preorder: "preorder",
} as const;

/**
 * Google Merchant Center product feed (RSS 2.0) — powers free product listings on
 * Google Search, Shopping and Images. Add it in Merchant Center → Products → Feeds →
 * "Scheduled fetch" with the URL https://<site>/merchant-feed.xml.
 */
export const Route = createFileRoute("/merchant-feed.xml")({
  server: {
    handlers: {
      GET: async () => {
        const products = mergeProducts(await getConfig("content_products")).filter(isVisible);
        const items = products.map((p) => {
          const fields = [
            ["g:id", p.id],
            ["g:title", `${p.name} — Handmade in Kashmir`],
            ["g:description", p.description],
            ["g:link", absoluteUrl(`/shop/${p.id}`)],
            ["g:image_link", absoluteUrl(p.image)],
            ["g:availability", availability[p.availability]],
            ["g:price", `${p.price.toFixed(2)} ${CURRENCY}`],
            ["g:condition", "new"],
            ["g:brand", SHOP_BRAND],
            ["g:identifier_exists", "no"],
            ["g:google_product_category", p.googleCategory],
            ["g:product_type", `Kashmiri handicrafts > ${p.category}`],
            ["g:material", p.material],
            ...p.details.slice(0, 3).map((d) => ["g:product_highlight", d] as const),
          ];
          const shipping =
            shopPolicy.shippingFeeIndia != null
              ? `      <g:shipping><g:country>IN</g:country><g:price>${shopPolicy.shippingFeeIndia.toFixed(2)} ${CURRENCY}</g:price></g:shipping>`
              : null;
          return [
            "    <item>",
            ...fields.map(([k, v]) => `      <${k}>${xmlEscape(String(v))}</${k}>`),
            shipping,
            "    </item>",
          ]
            .filter(Boolean)
            .join("\n");
        });

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">`,
          `  <channel>`,
          `    <title>${xmlEscape(SITE_NAME)} — Kashmiri crafts</title>`,
          `    <link>${SITE_URL}/shop</link>`,
          `    <description>Pashmina, saffron, carpets and handicrafts from Kashmir</description>`,
          ...items,
          `  </channel>`,
          `</rss>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
