import { createFileRoute, Link } from "@tanstack/react-router";

import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { TripCard } from "@/components/Destinations";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { regionOf, regions, themesOf, tripThemes, type Region } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/seo";
import { useDestinations } from "@/lib/site-content";

type TripSearch = { region?: Region; theme?: string };

const copy: Record<string, { h1: string; sub: string }> = {
  all: {
    h1: "All trips",
    sub: "Kashmir day trips, Himalayan road trips, beaches, pilgrimages and trips abroad — all planned by our team.",
  },
  Kashmir: {
    h1: "Kashmir trips",
    sub: "Houseboats, meadows and snow — day trips and tours from Srinagar.",
  },
  Domestic: {
    h1: "Domestic trips across India",
    sub: "Islands, backwaters, coffee hills and the Himalaya.",
  },
  International: {
    h1: "International trips",
    sub: "Bali, Dubai, Maldives, Sri Lanka, Thailand, Vietnam and Japan — planned end to end.",
  },
  Pilgrimage: {
    h1: "Pilgrimage tours",
    sub: "Vaishno Devi, Amarnath, Kedarnath, Varanasi and more, with darshan and stays arranged.",
  },
  Couple: {
    h1: "Trips for two",
    sub: "Romantic escapes — houseboats, islands and mountain hideaways.",
  },
  Group: {
    h1: "Group trips",
    sub: "Small-group adventures with a trip captain, new friends and zero hassle.",
  },
  Beaches: { h1: "Beach trips", sub: "Sun, sand and sea — from Gokarna to the Maldives." },
  Mountains: {
    h1: "Mountain trips",
    sub: "Snow, meadows and high passes across the Himalaya and beyond.",
  },
};

export const Route = createFileRoute("/trips")({
  validateSearch: (search: Record<string, unknown>): TripSearch => ({
    region: regions.includes(search.region as Region) ? (search.region as Region) : undefined,
    theme:
      typeof search.theme === "string" && tripThemes.includes(search.theme)
        ? search.theme
        : undefined,
  }),
  head: () => {
    const title = "Kashmir, India & International Trips | KashmirVale";
    const description =
      "Browse KashmirVale trips — Kashmir day trips, domestic getaways, international holidays and pilgrimage tours, with clear inclusions and local support.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: absoluteUrl("/trips") },
      ],
      links: [{ rel: "canonical", href: absoluteUrl("/trips") }],
    };
  },
  component: Trips,
});

function Trips() {
  const { region, theme } = Route.useSearch();
  const { data: destinations } = useDestinations();
  const list = destinations.filter(
    (d) => (!region || regionOf(d) === region) && (!theme || themesOf(d).includes(theme)),
  );
  const key = region ?? theme ?? "all";
  const c = copy[key] ?? copy.all;

  return (
    <main className="overflow-x-hidden">
      <Navbar />
      <section className="bg-gradient-deep pb-12 pt-32 text-white">
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <nav aria-label="Breadcrumb" className="text-sm text-white/70">
            <Link to="/" className="hover:text-white">
              Home
            </Link>{" "}
            <span className="mx-1.5">/</span> <span className="text-white">Trips</span>
          </nav>
          <h1 className="mt-5 text-4xl font-bold sm:text-6xl">{c.h1}</h1>
          <p className="mt-3 max-w-2xl text-white/80">{c.sub}</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-6">
        <div className="space-y-3">
          <div
            role="group"
            aria-label="Filter by region"
            className="flex gap-2 overflow-x-auto pb-1"
          >
            <Link to="/trips" search={{ theme }} className="chip" data-active={!region}>
              All regions
            </Link>
            {regions.map((r) => (
              <Link
                key={r}
                to="/trips"
                search={{ region: r, theme }}
                className="chip"
                data-active={region === r}
              >
                {r}
              </Link>
            ))}
          </div>
          <div
            role="group"
            aria-label="Filter by theme"
            className="flex gap-2 overflow-x-auto pb-1"
          >
            <Link to="/trips" search={{ region }} className="chip" data-active={!theme}>
              All themes
            </Link>
            {tripThemes.map((t) => (
              <Link
                key={t}
                to="/trips"
                search={{ region, theme: t }}
                className="chip"
                data-active={theme === t}
              >
                {t}
              </Link>
            ))}
          </div>
        </div>

        <p className="mt-8 text-sm text-muted-foreground">
          {list.length} trip{list.length === 1 ? "" : "s"}
        </p>
        {list.length ? (
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((d, i) => (
              <TripCard key={d.slug} d={d} index={i} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-[1.25rem] border border-border bg-muted p-10 text-center">
            <p className="font-semibold">No trips match these filters yet.</p>
            <Link to="/trips" className="btn-brand mt-4 px-5 py-2.5 text-sm">
              Show all trips
            </Link>
          </div>
        )}
      </section>

      <Footer />
      <FloatingWhatsApp />
    </main>
  );
}
