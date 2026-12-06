import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronDown,
  Menu,
  Moon,
  Phone,
  ShoppingBag,
  Sun,
  User,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useFeatureFlags } from "@/lib/settings";
import { useCart } from "@/lib/cart";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/auth";
import { destinationFilters, experienceSlug, regionOf, type Region } from "@/lib/catalog";
import { policies } from "@/lib/policies";
import { telLink, whatsappLink } from "@/lib/contact";
import { useContact, useDestinations, useExperiences } from "@/lib/site-content";
import { WhatsAppIcon } from "@/components/brand/SectionHeading";
import logoEmblem from "@/assets/logo-emblem.png";

type MenuKey = "Kashmir" | "Domestic" | "International" | "Pilgrimage" | "more" | null;
const regionMenus: Exclude<MenuKey, "more" | null>[] = [
  "Kashmir",
  "Domestic",
  "International",
  "Pilgrimage",
];

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`flex items-center gap-2.5 ${className}`} aria-label="KashmirVale home">
      <img
        src={logoEmblem}
        alt=""
        width={44}
        height={44}
        className="size-11 shrink-0 object-contain drop-shadow-sm"
      />
      <span className="leading-tight">
        <span className="block font-display text-[1.05rem] font-bold text-white">
          Kashmir<span className="text-saffron">Vale</span>
        </span>
        <span className="block whitespace-nowrap text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-white/70">
          Paradise, planned
        </span>
      </span>
    </Link>
  );
}

/** `solid` is kept for backwards compatibility with routes that pass it; the bar is always solid now. */
export function Navbar(_props: { solid?: boolean } = {}) {
  const { data: flags } = useFeatureFlags();
  const { data: destinations } = useDestinations();
  const { data: experiences } = useExperiences();
  const { data: contact } = useContact();
  const { count, openCart } = useCart();
  const { theme, toggle } = useTheme();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState<MenuKey>(null);
  const [mobile, setMobile] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  const wa = whatsappLink(contact);
  const tel = telLink(contact);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(null);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(null);
        setMobile(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  function planTrip() {
    setMobile(false);
    if (flags.ai_planner) {
      if (!user) navigate({ to: "/auth", search: { redirect: "/#planner" } });
      else navigate({ to: "/", hash: "planner" });
    } else navigate({ to: "/", hash: "enquiry" });
  }

  const groups = destinationFilters
    .filter((f) => f !== "All places")
    .map((f) => ({
      title: f,
      items: destinations.filter((d) => regionOf(d) === "Kashmir" && d.filter === f),
    }))
    .filter((g) => g.items.length);

  const byRegion = (r: Region) => destinations.filter((d) => regionOf(d) === r);

  const moreLinks = [
    { label: "All trips", desc: "Every trip, filter by region & theme", href: "/trips" },
    { label: "About us", desc: "The local team behind KashmirVale", href: "/#about" },
    flags.ai_planner && {
      label: "AI trip planner",
      desc: "A day-by-day plan in seconds",
      href: "/#planner",
    },
    flags.packages && {
      label: "Packages",
      desc: "Our most-booked Kashmir trips",
      href: "/#packages",
    },
    flags.reviews && { label: "Reviews", desc: "Stories from travellers", href: "/#reviews" },
    { label: "FAQ", desc: "Seasons, packing, payments", href: "/#faq" },
    flags.enquiry_form && {
      label: "Get a quote",
      desc: "We reply within the day",
      href: "/#enquiry",
    },
  ].filter(Boolean) as { label: string; desc: string; href: string }[];

  const trigger = (key: Exclude<MenuKey, null>, label: string) => (
    <button
      type="button"
      aria-expanded={open === key}
      onClick={() => setOpen(open === key ? null : key)}
      onMouseEnter={() => setOpen(key)}
      className={`inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium text-white transition-colors ${open === key ? "bg-white/15" : "hover:bg-white/10"}`}
    >
      {label}{" "}
      <ChevronDown
        className={`size-3.5 transition-transform ${open === key ? "rotate-180" : ""}`}
      />
    </button>
  );

  const iconBtn = "relative rounded-full p-2.5 text-white transition-colors hover:bg-white/10";

  return (
    <header
      ref={navRef}
      className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-brand-deep/95 text-white backdrop-blur-md"
      onMouseLeave={() => setOpen(null)}
    >
      <nav className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />

        <div className="hidden items-center gap-0.5 xl:flex">
          <a
            href="/#top"
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand"
          >
            Explore
          </a>
          {regionMenus.map((r) => trigger(r, r))}
          {flags.shop && (
            <Link
              to="/shop"
              className="rounded-full px-3.5 py-2 text-sm font-medium text-white hover:bg-white/10"
            >
              Shop
            </Link>
          )}
          {trigger("more", "More")}
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          {tel && (
            <a
              href={tel}
              aria-label={`Call us on ${contact.phone}`}
              title={`Call ${contact.phone}`}
              className={`${iconBtn} hidden sm:inline-flex`}
            >
              <Phone className="size-5" />
            </a>
          )}
          <button onClick={toggle} aria-label="Toggle theme" className={iconBtn}>
            {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </button>
          <button onClick={openCart} aria-label="Open cart" className={iconBtn}>
            <ShoppingBag className="size-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-saffron text-[11px] font-bold text-ink">
                {count}
              </span>
            )}
          </button>
          <Link
            to={user ? (isAdmin ? "/admin" : "/dashboard") : "/auth"}
            aria-label="Account"
            className={iconBtn}
          >
            <User className="size-5" />
          </Link>
          {wa ? (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-whatsapp hidden shrink-0 whitespace-nowrap px-5 py-2.5 text-sm md:inline-flex"
            >
              <WhatsAppIcon /> Plan My Trip
            </a>
          ) : (
            <button
              onClick={planTrip}
              className="btn-whatsapp hidden shrink-0 whitespace-nowrap px-5 py-2.5 text-sm md:inline-flex"
            >
              <WhatsAppIcon /> Plan My Trip
            </button>
          )}
          <button
            onClick={() => setMobile((m) => !m)}
            aria-label="Menu"
            aria-expanded={mobile}
            className={`${iconBtn} xl:hidden`}
          >
            {mobile ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      {/* Desktop mega-menus */}
      {open && (
        <div className="absolute inset-x-0 top-full hidden xl:block">
          <div className="mx-auto max-w-5xl px-6">
            <div
              className={`mt-2 rounded-2xl border border-border bg-popover p-6 text-popover-foreground shadow-elegant ${open !== "Kashmir" && open !== "more" ? "ml-auto mr-[22%] w-fit" : ""}`}
            >
              {open === "Kashmir" && (
                <>
                  <Link
                    to="/trips"
                    search={{ region: "Kashmir" }}
                    onClick={() => setOpen(null)}
                    className="eyebrow border-none"
                  >
                    View all Kashmir trips →
                  </Link>
                  <div className="mt-4 grid grid-cols-4 gap-6">
                    {groups.map((g) => (
                      <div key={g.title}>
                        <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em]">
                          {g.title}
                        </p>
                        <ul className="mt-2 space-y-1.5">
                          {g.items.map((d) => (
                            <li key={d.slug}>
                              <Link
                                to="/destinations/$slug"
                                params={{ slug: d.slug }}
                                onClick={() => setOpen(null)}
                                className="text-sm text-muted-foreground hover:text-link"
                              >
                                {d.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </>
              )}
              {open && open !== "Kashmir" && open !== "more" && (
                <div className="max-w-sm">
                  <Link
                    to="/trips"
                    search={{ region: open }}
                    onClick={() => setOpen(null)}
                    className="eyebrow border-none"
                  >
                    View all {open} →
                  </Link>
                  <p className="mt-4 text-[0.68rem] font-bold uppercase tracking-[0.16em]">
                    {open}
                  </p>
                  <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5">
                    {byRegion(open).map((d) => (
                      <li key={d.slug}>
                        <Link
                          to="/destinations/$slug"
                          params={{ slug: d.slug }}
                          onClick={() => setOpen(null)}
                          className="text-sm text-muted-foreground hover:text-link"
                        >
                          {d.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {open === "more" && (
                <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-6">
                  <div className="grid content-start gap-1">
                    {moreLinks.map((l) => (
                      <a
                        key={l.href}
                        href={l.href}
                        onClick={() => setOpen(null)}
                        className="group flex items-center gap-3 rounded-xl p-3 hover:bg-muted"
                      >
                        <span className="flex size-9 items-center justify-center rounded-full bg-brand text-white">
                          <ArrowRight className="size-4" />
                        </span>
                        <span>
                          <span className="block text-sm font-semibold">{l.label}</span>
                          <span className="block text-xs text-muted-foreground">{l.desc}</span>
                        </span>
                      </a>
                    ))}
                  </div>
                  <div>
                    <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em]">
                      Experiences
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {experiences.map((e) => (
                        <li key={e.id}>
                          <Link
                            to="/experiences/$slug"
                            params={{ slug: experienceSlug(e) }}
                            onClick={() => setOpen(null)}
                            className="text-sm text-muted-foreground hover:text-link"
                          >
                            {e.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em]">Policies</p>
                    <ul className="mt-2 space-y-1.5">
                      {policies.map((p) => (
                        <li key={p.slug}>
                          <Link
                            to="/policies/$slug"
                            params={{ slug: p.slug }}
                            onClick={() => setOpen(null)}
                            className="text-sm text-muted-foreground hover:text-link"
                          >
                            {p.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile menu */}
      {mobile && (
        <div className="max-h-[calc(100vh-4.5rem)] overflow-y-auto border-t border-white/10 bg-background text-foreground px-5 pb-8 pt-4 xl:hidden">
          {regionMenus.map((r) => (
            <details key={r} className="border-b border-border py-2" open={r === "Kashmir"}>
              <summary className="flex cursor-pointer list-none items-center justify-between py-1.5 font-semibold">
                {r} <ChevronDown className="size-4" />
              </summary>
              <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 pb-2">
                {byRegion(r).map((d) => (
                  <Link
                    key={d.slug}
                    to="/destinations/$slug"
                    params={{ slug: d.slug }}
                    onClick={() => setMobile(false)}
                    className="text-sm text-muted-foreground"
                  >
                    {d.name}
                  </Link>
                ))}
                <Link
                  to="/trips"
                  search={{ region: r }}
                  onClick={() => setMobile(false)}
                  className="text-sm font-semibold text-link"
                >
                  View all →
                </Link>
              </div>
            </details>
          ))}
          <div className="mt-6 grid gap-1 border-t border-border pt-4">
            <a href="/#experiences" onClick={() => setMobile(false)} className="py-2 font-semibold">
              Experiences
            </a>
            {flags.shop && (
              <Link to="/shop" onClick={() => setMobile(false)} className="py-2 font-semibold">
                Shop
              </Link>
            )}
            {moreLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMobile(false)}
                className="py-2 font-semibold"
              >
                {l.label}
              </a>
            ))}
          </div>
          <div className="mt-6 grid gap-3">
            {wa ? (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp px-5 py-3"
              >
                <WhatsAppIcon /> Plan My Trip on WhatsApp
              </a>
            ) : (
              <button onClick={planTrip} className="btn-whatsapp px-5 py-3">
                <WhatsAppIcon /> Plan My Trip
              </button>
            )}
            {tel && (
              <a href={tel} className="btn-ghost-pill px-5 py-3">
                <Phone className="size-4" /> Call {contact.phone}
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
