import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Headphones,
  Instagram,
  MapPinned,
  ShieldCheck,
  Users,
} from "lucide-react";

import aboutImg from "@/assets/dest-dal-lake.jpg";
import { regionOf, resolveImage, themesOf } from "@/lib/catalog";
import { themeImages } from "@/lib/trips-data";
import { useDestinations, useSectionStyles, useSocialLinks } from "@/lib/site-content";
import { AccentText, SectionHeading } from "@/components/brand/SectionHeading";
import { TripCard } from "./Destinations";
import { Reveal } from "./Reveal";

const topTripFilters = ["All trips", "Kashmir", "Couple", "Group", "Pilgrimage", "International"];

/** "Our top sellers" — multi-day trips with theme chips, like the reference site. */
export function TopTrips() {
  const { data: destinations } = useDestinations();
  const { data: styles } = useSectionStyles();
  const [filter, setFilter] = useState("All trips");
  const multiDay = destinations.filter((d) => regionOf(d) !== "Kashmir");
  const list =
    filter === "All trips"
      ? multiDay
      : filter === "Kashmir"
        ? destinations.filter((d) => regionOf(d) === "Kashmir")
        : destinations.filter((d) => themesOf(d).includes(filter));

  return (
    <section id="trips" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 sm:px-6 sm:py-24">
      <Reveal>
        <SectionHeading
          eyebrow="Our top sellers"
          title={styles.trips_title}
          subtitle={styles.trips_subtitle}
          aside={
            <div
              role="group"
              aria-label="Filter trips"
              className="flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:justify-end"
            >
              {topTripFilters.map((f) => (
                <button
                  key={f}
                  type="button"
                  data-active={filter === f}
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                  className="chip"
                >
                  {f}
                </button>
              ))}
            </div>
          }
        />
      </Reveal>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.slice(0, 9).map((d, i) => (
          <TripCard key={d.slug} d={d} index={i} />
        ))}
      </div>
      <div className="mt-10 text-center">
        <Link to="/trips" className="btn-ghost-pill px-6 py-3">
          View all {destinations.length} trips <ArrowRight className="size-4" />
        </Link>
      </div>
    </section>
  );
}

const themeCards = [
  {
    theme: "Pilgrimage",
    title: "Sacred Journeys",
    text: "Vaishno Devi, Amarnath, Kedarnath and the ghats of Kashi — travel that touches the soul.",
  },
  {
    theme: "Couple",
    title: "Trips for Two",
    text: "Houseboats, island beaches and mountain hideaways, handpicked for couples.",
  },
  {
    theme: "Group",
    title: "Better Together",
    text: "Small-group adventures across India — shared moments, new friends, zero hassle.",
  },
  {
    theme: "International",
    title: "Beyond Borders",
    text: "Bali, Dubai, Maldives and more — trips abroad, planned end to end.",
  },
];

/** "Trips for every kind of traveller" — four large theme cards. */
export function ThemeCards() {
  const { data: styles } = useSectionStyles();
  return (
    <section className="bg-muted py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6">
        <Reveal>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="eyebrow">Find your trip</p>
              <h2 className="mt-4 text-4xl font-bold leading-[1.05] sm:text-5xl">
                <AccentText text={styles.themes_title} />
              </h2>
            </div>
            <p className="max-w-md text-muted-foreground">{styles.themes_subtitle}</p>
          </div>
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {themeCards.map((c, i) => (
            <Reveal key={c.theme} delay={i % 2}>
              <Link
                to="/trips"
                search={{ theme: c.theme }}
                className="group relative block aspect-[16/9] overflow-hidden rounded-[1.5rem] text-white shadow-soft"
              >
                <img
                  src={resolveImage(themeImages[c.theme])}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/5" />
                <span className="absolute right-5 top-5 flex size-11 items-center justify-center rounded-full bg-white/20 backdrop-blur-md transition-colors group-hover:bg-white group-hover:text-ink">
                  <ArrowUpRight className="size-5" />
                </span>
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.22em] text-white/80">
                    {c.theme === "Couple"
                      ? "Couple trips"
                      : c.theme === "Group"
                        ? "Group trips"
                        : c.theme}
                  </p>
                  <h3 className="mt-1 text-3xl font-bold sm:text-4xl">{c.title}</h3>
                  <p className="mt-2 max-w-md text-sm text-white/85 sm:text-base">{c.text}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const stripThemes = [
  "Kashmir",
  "Beaches",
  "Mountains",
  "Couple",
  "Group",
  "Pilgrimage",
  "International",
];
const stripLabel: Record<string, string> = { Couple: "Couple Trips", Group: "Group Trips" };

/** Auto-scrolling strip of theme photos + "Follow on Instagram" button. */
export function InstagramStrip() {
  const { data: styles } = useSectionStyles();
  const { data: social } = useSocialLinks();
  const cards = [...stripThemes, ...stripThemes]; // duplicated for a seamless loop
  return (
    <section aria-label="Trip themes" className="overflow-hidden py-20 sm:py-24">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div>
          <p className="eyebrow">As loved on Instagram</p>
          <h2 className="mt-4 text-4xl font-bold sm:text-5xl">
            <AccentText text={styles.instagram_title} />
          </h2>
        </div>
        <a
          href={social.instagram}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-fit items-center gap-2 rounded-full bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#515bd4] px-6 py-3 font-semibold text-white shadow-soft transition-transform hover:-translate-y-0.5"
        >
          <Instagram className="size-5" /> See us on Instagram
        </a>
      </div>
      <div
        className="mt-10 flex w-max animate-marquee gap-5 px-2"
        style={{ ["--marquee-duration" as string]: "45s" }}
      >
        {cards.map((t, i) => (
          <Link
            key={`${t}-${i}`}
            to="/trips"
            search={t === "Kashmir" ? { region: "Kashmir" } : { theme: t }}
            aria-hidden={i >= stripThemes.length}
            tabIndex={i >= stripThemes.length ? -1 : undefined}
            className="group relative block h-80 w-64 shrink-0 overflow-hidden rounded-[1.5rem] sm:h-96 sm:w-72"
          >
            <img
              src={resolveImage(themeImages[t])}
              alt=""
              loading="lazy"
              className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 text-white">
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-white/80">
                Theme
              </p>
              <p className="text-2xl font-bold">{stripLabel[t] ?? t}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

const reasons = [
  {
    icon: MapPinned,
    title: "Planned by locals",
    text: "A Srinagar team that knows which valley is clear, which road is open and where the best kahwa is.",
  },
  {
    icon: ShieldCheck,
    title: "Honest, clear pricing",
    text: "What you see is what you pay — inclusions and exclusions listed on every trip.",
  },
  {
    icon: Users,
    title: "Small groups & private trips",
    text: "Travel with a small group or just your people, never a 50-seat bus.",
  },
  {
    icon: Headphones,
    title: "Support before & during",
    text: "A real person on WhatsApp from the first question to the drive home.",
  },
];

export function WhyUs() {
  const { data: styles } = useSectionStyles();
  return (
    <section className="bg-brand-deep py-20 text-white sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6">
        <Reveal>
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-saffron">Why us</p>
          <h2 className="mt-4 max-w-3xl text-4xl font-bold leading-[1.05] sm:text-5xl">
            <AccentText
              text={styles.why_title}
              accentClassName="font-[family-name:var(--font-italic)] italic font-semibold text-saffron"
            />
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} delay={i % 4}>
              <div className="h-full rounded-[1.25rem] border border-white/10 bg-white/5 p-6">
                <span className="flex size-12 items-center justify-center rounded-full bg-brand text-white">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-5 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function About() {
  const { data: styles } = useSectionStyles();
  const { data: destinations } = useDestinations();
  return (
    <section
      id="about"
      className="mx-auto grid max-w-7xl scroll-mt-24 items-center gap-12 px-5 py-20 sm:px-6 sm:py-24 lg:grid-cols-2"
    >
      <Reveal>
        <div className="relative">
          <img
            src={aboutImg}
            alt="Shikara on Dal Lake in Srinagar"
            loading="lazy"
            className="aspect-[4/5] w-full rounded-[1.75rem] object-cover"
          />
          <div className="absolute -bottom-6 right-6 rounded-2xl border border-border bg-card px-6 py-4 shadow-elegant">
            <p className="font-display text-4xl font-bold text-brand">{destinations.length}+</p>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-muted-foreground">
              Places & trips
            </p>
          </div>
        </div>
      </Reveal>
      <Reveal delay={1}>
        <p className="eyebrow">About us</p>
        <h2 className="mt-4 text-4xl font-bold leading-[1.05] sm:text-5xl">
          <AccentText text={styles.about_title} />
        </h2>
        <p className="mt-6 text-lg leading-relaxed text-foreground/80">{styles.about_text}</p>
        <p className="mt-4 leading-relaxed text-muted-foreground">{styles.about_text_2}</p>
        <a
          href="#enquiry"
          className="mt-8 inline-flex items-center gap-2 border-b-2 border-foreground pb-1 font-semibold"
        >
          Talk to our team <ArrowRight className="size-4" />
        </a>
      </Reveal>
    </section>
  );
}
