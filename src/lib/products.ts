import carpet from "@/assets/shop-carpet.jpg";
import pashmina from "@/assets/shop-pashmina.jpg";
import cap from "@/assets/shop-cap.jpg";
import papier from "@/assets/shop-papier.jpg";
import saffron from "@/assets/shop-saffron.jpg";
import walnut from "@/assets/shop-walnut.jpg";
import kahwa from "@/assets/shop-kahwa.jpg";
import cushion from "@/assets/shop-cushion.jpg";

export type Product = {
  /** Also the cart id and the URL slug: /shop/<id>. Never change an existing id — it breaks Google listings. */
  id: string;
  name: string;
  tagline: string;
  price: number; // in INR
  image: string;
  category: string;
  /** Longer description for the product page, meta description and Google Merchant feed. */
  description: string;
  /** Short facts shown as bullet points on the product page. */
  details: string[];
  material: string;
  /** Google product taxonomy path — https://www.google.com/basepages/producttype/taxonomy.en-US.txt */
  googleCategory: string;
  availability: "in_stock" | "out_of_stock" | "preorder";
  /** false hides the product from the shop, feed and checkout (admin "Hidden"). */
  active?: boolean;
  /** Extra photos for the product page gallery. */
  gallery?: string[];
  /** Admin: removed built-in product (kept so it doesn't come back). */
  _deleted?: boolean;
  /** Admin: hidden from the shop (same effect as active: false). */
  hidden?: boolean;
};

export const SHOP_BRAND = "KashmirVale";

export const products: Product[] = [
  {
    id: "silk-carpet",
    name: "Handwoven Silk Carpet",
    tagline: "Knotted by master artisans over months — a timeless heirloom.",
    price: 38999,
    image: carpet,
    category: "Home",
    description:
      "A hand-knotted Kashmiri silk carpet, woven knot by knot by master artisans in the Kashmir valley. Traditional floral and medallion motifs, a soft silk sheen that changes with the light, and the kind of craftsmanship that turns a rug into a family heirloom.",
    details: [
      "Hand-knotted in Kashmir",
      "Traditional Persian-inspired motifs",
      "Silk pile with a natural sheen",
    ],
    material: "Silk",
    googleCategory: "Home & Garden > Decor > Rugs",
    availability: "in_stock",
  },
  {
    id: "pashmina-shawl",
    name: "Pure Pashmina Shawl",
    tagline: "Feather-light cashmere with delicate sozni embroidery.",
    price: 12999,
    image: pashmina,
    category: "Apparel",
    description:
      "A feather-light Kashmiri pashmina shawl finished with delicate hand sozni embroidery. Warm without bulk, soft against the skin, and easy to wear as a wrap over winter coats or evening outfits — the classic Kashmir keepsake.",
    details: ["Pashmina (cashmere) wool", "Hand sozni needlework", "Handmade in Kashmir"],
    material: "Pashmina wool",
    googleCategory: "Apparel & Accessories > Clothing Accessories > Scarves & Shawls",
    availability: "in_stock",
  },
  {
    id: "kashmiri-cap",
    name: "Embroidered Wool Cap",
    tagline: "A vibrant traditional skullcap with hand threadwork.",
    price: 1499,
    image: cap,
    category: "Apparel",
    description:
      "A traditional Kashmiri wool skullcap decorated with bright hand threadwork. A warm, colourful everyday cap and an easy gift to bring home from the valley.",
    details: ["Wool body", "Hand embroidered", "Traditional Kashmiri design"],
    material: "Wool",
    googleCategory: "Apparel & Accessories > Clothing Accessories > Hats",
    availability: "in_stock",
  },
  {
    id: "papier-mache",
    name: "Papier-Mâché Box Set",
    tagline: "Hand-painted gold florals on deep lapis blue.",
    price: 2799,
    image: papier,
    category: "Decor",
    description:
      "A set of Kashmiri papier-mâché boxes, shaped by hand and painted with gold floral patterns on a deep lapis-blue ground. Use them for jewellery, keepsakes or simply as a bright piece of Kashmiri craft on a shelf.",
    details: [
      "Hand-painted papier-mâché",
      "Gold floral motifs on lapis blue",
      "Made by Srinagar artisans",
    ],
    material: "Papier-mâché",
    googleCategory: "Home & Garden > Decor > Decorative Jars",
    availability: "in_stock",
  },
  {
    id: "saffron",
    name: "Premium Kashmiri Saffron",
    tagline: "Pure Mongra saffron threads — the world's finest.",
    price: 1999,
    image: saffron,
    category: "Gourmet",
    description:
      "Kashmiri Mongra saffron threads from the fields of Pampore — deep crimson stigmas with a strong aroma and rich colour. A few threads are enough for biryani, kahwa, kheer and desserts.",
    details: [
      "Mongra grade saffron threads",
      "Grown in Pampore, Kashmir",
      "For kahwa, biryani and desserts",
    ],
    material: "Saffron threads",
    googleCategory: "Food, Beverages & Tobacco > Food Items > Seasonings & Spices > Herbs & Spices",
    availability: "in_stock",
  },
  {
    id: "kahwa-gift-set",
    name: "Kashmiri Kahwa Gift Set",
    tagline: "A brass tea caddy and traditional glasses for sharing saffron-spiced kahwa.",
    price: 2499,
    image: kahwa,
    category: "Gourmet",
    description:
      "A Kashmiri kahwa gift set with a brass tea caddy and traditional glasses — everything you need to brew and share the valley's saffron-and-cardamom green tea at home.",
    details: ["Brass tea caddy", "Traditional kahwa glasses", "Gift-ready packing"],
    material: "Brass & glass",
    googleCategory: "Home & Garden > Kitchen & Dining > Tableware > Drinkware",
    availability: "in_stock",
  },
  {
    id: "sozni-cushion-cover",
    name: "Sozni Embroidered Cushion Cover",
    tagline: "Detailed needlework brings Kashmiri floral artistry into your home.",
    price: 3499,
    image: cushion,
    category: "Home",
    description:
      "A cushion cover hand-embroidered in Kashmiri sozni needlework, with fine floral motifs that bring the valley's craft into your living room.",
    details: ["Hand sozni embroidery", "Floral Kashmiri motifs", "Made by Srinagar artisans"],
    material: "Fabric with sozni embroidery",
    googleCategory: "Home & Garden > Decor > Throw Pillows",
    availability: "in_stock",
  },
  {
    id: "walnut-bowl",
    name: "Carved Walnut Wood Bowl",
    tagline: "Intricately relief-carved from Kashmiri walnut wood.",
    price: 4499,
    image: walnut,
    category: "Decor",
    description:
      "A bowl relief-carved by hand from Kashmiri walnut wood, with the deep grain and intricate leaf-and-flower carving the valley's woodworkers are known for. A warm decorative piece for a table or shelf.",
    details: ["Kashmiri walnut wood", "Hand relief-carved", "Natural wood grain finish"],
    material: "Walnut wood",
    googleCategory: "Home & Garden > Decor > Decorative Bowls",
    availability: "in_stock",
  },
];

export const productCategories = ["All", ...Array.from(new Set(products.map((p) => p.category)))];

export const getProduct = (id: string) => products.find((p) => p.id === id);

export function formatINR(amount: number) {
  return "₹" + amount.toLocaleString("en-IN");
}

/**
 * Admin-managed products (site_config "content_products") merged over the built-in list by id.
 * Built-in photos are bundled assets whose URLs change on every build, so a stale
 * stored "/assets/…" URL falls back to the current bundled image.
 */
export function mergeProducts(stored: unknown): Product[] {
  if (!Array.isArray(stored) || !stored.length) return products;
  const defaults = new Map(products.map((p) => [p.id, p]));
  const seen = new Set<string>();
  const merged = (stored as Partial<Product>[])
    .filter(
      (p): p is Partial<Product> & { id: string } => typeof p?.id === "string" && p.id.length > 0,
    )
    .map((p) => {
      seen.add(p.id);
      const base = defaults.get(p.id);
      const image = p.image && !/^\/(assets|src)\//.test(p.image) ? p.image : (base?.image ?? "");
      return {
        tagline: "",
        description: "",
        details: [],
        material: "",
        category: "Other",
        googleCategory: "Arts & Entertainment > Hobbies & Creative Arts > Arts & Crafts",
        availability: "in_stock" as const,
        price: 0,
        name: "Untitled product",
        ...base,
        ...p,
        image,
      } as Product;
    });
  return [...merged, ...products.filter((p) => !seen.has(p.id))];
}

/** Same list, including products an admin deleted (for the admin editor only). */
export const mergeProductsForAdmin = mergeProducts;

export const isVisible = (p: Product) =>
  p.active !== false && !p.hidden && !p._deleted && p.price > 0;
