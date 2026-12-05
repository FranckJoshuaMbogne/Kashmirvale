import { SHOP_BRAND, type Product } from "@/lib/products";
import { CURRENCY, SITE_NAME, absoluteUrl, priceValidUntil, shopPolicy } from "@/lib/seo";

const schemaAvailability = {
  in_stock: "https://schema.org/InStock",
  out_of_stock: "https://schema.org/OutOfStock",
  preorder: "https://schema.org/PreOrder",
} as const;

export const productUrl = (p: Product) => absoluteUrl(`/shop/${p.id}`);

/** schema.org Product + Offer — what Google reads for product rich results & free listings. */
export function productJsonLd(p: Product) {
  const offer: Record<string, unknown> = {
    "@type": "Offer",
    url: productUrl(p),
    priceCurrency: CURRENCY,
    price: p.price.toFixed(2),
    priceValidUntil: priceValidUntil(),
    availability: schemaAvailability[p.availability],
    itemCondition: "https://schema.org/NewCondition",
    seller: { "@type": "Organization", name: SITE_NAME },
  };

  if (shopPolicy.shippingFeeIndia != null) {
    const shipping: Record<string, unknown> = {
      "@type": "OfferShippingDetails",
      shippingRate: {
        "@type": "MonetaryAmount",
        value: shopPolicy.shippingFeeIndia,
        currency: CURRENCY,
      },
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
    };
    if (shopPolicy.handlingDays && shopPolicy.transitDays) {
      shipping.deliveryTime = {
        "@type": "ShippingDeliveryTime",
        handlingTime: {
          "@type": "QuantitativeValue",
          minValue: shopPolicy.handlingDays[0],
          maxValue: shopPolicy.handlingDays[1],
          unitCode: "DAY",
        },
        transitTime: {
          "@type": "QuantitativeValue",
          minValue: shopPolicy.transitDays[0],
          maxValue: shopPolicy.transitDays[1],
          unitCode: "DAY",
        },
      };
    }
    offer.shippingDetails = shipping;
  }
  if (shopPolicy.returnDays != null) {
    offer.hasMerchantReturnPolicy = {
      "@type": "MerchantReturnPolicy",
      applicableCountry: "IN",
      returnPolicyCategory:
        shopPolicy.returnDays > 0
          ? "https://schema.org/MerchantReturnFiniteReturnWindow"
          : "https://schema.org/MerchantReturnNotPermitted",
      ...(shopPolicy.returnDays > 0
        ? {
            merchantReturnDays: shopPolicy.returnDays,
            returnMethod: "https://schema.org/ReturnByMail",
          }
        : {}),
    };
  }

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl(p)}#product`,
    name: p.name,
    description: p.description,
    image: [absoluteUrl(p.image)],
    sku: p.id,
    category: p.googleCategory,
    material: p.material,
    brand: { "@type": "Brand", name: SHOP_BRAND },
    countryOfOrigin: "IN",
    url: productUrl(p),
    offers: offer,
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  };
}

export function shopListJsonLd(list: Product[]) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Kashmiri handicrafts & saffron shop",
    url: absoluteUrl("/shop"),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: list.length,
      itemListElement: list.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: productUrl(p),
        name: p.name,
      })),
    },
  };
}
