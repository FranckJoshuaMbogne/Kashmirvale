import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Twitter,
  Youtube,
} from "lucide-react";

import { regions } from "@/lib/catalog";
import { policies } from "@/lib/policies";
import { telLink, whatsappLink } from "@/lib/contact";
import { useFeatureFlags } from "@/lib/settings";
import { useContact, useSectionStyles, useSocialLinks } from "@/lib/site-content";
import { AccentText, WhatsAppIcon } from "@/components/brand/SectionHeading";
import { Logo } from "./Navbar";
import { Reveal } from "./Reveal";

export function Footer() {
  const { data: sectionStyles } = useSectionStyles();
  const { data: contact } = useContact();
  const { data: flags } = useFeatureFlags();
  const { data: social } = useSocialLinks();

  const socials = [
    { icon: Instagram, url: social.instagram, label: "Instagram" },
    { icon: Facebook, url: social.facebook, label: "Facebook" },
    { icon: Twitter, url: social.twitter, label: "X / Twitter" },
    { icon: Youtube, url: social.youtube, label: "YouTube" },
  ].filter((s) => s.url);

  const wa = whatsappLink(contact);
  const tel = telLink(contact);
  const ctaHref = wa ?? (flags.ai_planner ? "/#planner" : "/#enquiry");

  const reach = [
    tel && { icon: Phone, label: "Call us", value: contact.phone, href: tel },
    contact.email && {
      icon: Mail,
      label: "Email",
      value: contact.email,
      href: `mailto:${contact.email}`,
    },
    wa && { icon: WhatsAppIcon, label: "WhatsApp", value: "Chat with us anytime", href: wa },
    { icon: MapPin, label: "Based in", value: "Srinagar, Kashmir", href: null },
  ].filter(Boolean) as {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    value: string;
    href: string | null;
  }[];

  return (
    <footer className="bg-brand-deep text-white">
      <div
        className="pt-4"
        style={{
          background: "linear-gradient(to bottom, var(--background) 55%, var(--brand-deep) 55%)",
        }}
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <Reveal>
            <div
              className="relative overflow-hidden rounded-[1.75rem] px-7 py-12 text-white sm:px-14 sm:py-16"
              style={{ background: "linear-gradient(135deg, var(--brand), oklch(0.36 0.17 300))" }}
            >
              <div className="grid items-center gap-8 lg:grid-cols-[1.3fr_0.7fr]">
                <div>
                  <p className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-saffron">
                    Let's go
                  </p>
                  <h2 className="mt-3 text-3xl font-bold leading-[1.05] sm:text-5xl">
                    <AccentText
                      text={sectionStyles.footer_cta_title}
                      accentClassName="font-[family-name:var(--font-italic)] italic font-semibold text-saffron"
                    />
                  </h2>
                  <p className="mt-4 max-w-xl text-white/75">{sectionStyles.footer_cta_subtitle}</p>
                </div>
                <div className="flex flex-col gap-3">
                  <a
                    href={ctaHref}
                    {...(wa ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="btn-whatsapp px-6 py-3.5"
                  >
                    {wa ? <WhatsAppIcon /> : null} {sectionStyles.footer_cta_button}{" "}
                    <ArrowRight className="size-4" />
                  </a>
                  {social.instagram && (
                    <a
                      href={social.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#515bd4] px-6 py-3.5 font-semibold text-white"
                    >
                      <Instagram className="size-4" /> Follow on Instagram
                    </a>
                  )}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-10 pt-14 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.8fr_0.8fr_1.3fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/75">
              Kashmir trips and Kashmiri crafts, planned by people who live here — from houseboat
              mornings to Gulmarg snow.
            </p>
            {socials.length > 0 && (
              <div className="mt-5 flex gap-2">
                {socials.map(({ icon: Icon, url, label }) => (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex size-9 items-center justify-center rounded-full bg-white/10 text-white transition-transform hover:bg-white/20 hover:-translate-y-0.5"
                  >
                    <Icon className="size-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-saffron">
              Explore
            </p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {regions.map((r) => (
                <li key={r}>
                  <Link to="/trips" search={{ region: r }} className="hover:underline">
                    {r === "Kashmir" ? "Kashmir trips" : r}
                  </Link>
                </li>
              ))}
              {(["Couple", "Group", "Beaches", "Mountains"] as const).map((t) => (
                <li key={t}>
                  <Link to="/trips" search={{ theme: t }} className="hover:underline">
                    {t === "Couple" ? "Couple trips" : t === "Group" ? "Group trips" : t}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-saffron">
              Company
            </p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href="/#experiences" className="hover:underline">
                  Experiences
                </a>
              </li>
              {flags.packages && (
                <li>
                  <a href="/#packages" className="hover:underline">
                    Packages
                  </a>
                </li>
              )}
              {flags.shop && (
                <li>
                  <Link to="/shop" className="hover:underline">
                    Shop Kashmiri crafts
                  </Link>
                </li>
              )}
              {flags.ai_planner && (
                <li>
                  <a href="/#planner" className="hover:underline">
                    AI trip planner
                  </a>
                </li>
              )}
              <li>
                <a href="/#about" className="hover:underline">
                  About us
                </a>
              </li>
              <li>
                <a href="/#faq" className="hover:underline">
                  FAQ
                </a>
              </li>
              {policies.map((p) => (
                <li key={p.slug}>
                  <Link to="/policies/$slug" params={{ slug: p.slug }} className="hover:underline">
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-saffron">
              Reach us
            </p>
            <div className="mt-4 grid gap-2.5">
              {reach.map(({ icon: Icon, label, value, href }) => {
                const inner = (
                  <>
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[0.62rem] font-bold uppercase tracking-[0.18em] text-white/60">
                        {label}
                      </span>
                      <span className="block truncate text-sm font-semibold">{value}</span>
                    </span>
                  </>
                );
                const cls =
                  "flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3";
                return href ? (
                  <a
                    key={label}
                    href={href}
                    {...(href.startsWith("http")
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                    className={`${cls} transition-colors hover:bg-white/10`}
                  >
                    {inner}
                  </a>
                ) : (
                  <div key={label} className={cls}>
                    {inner}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/15 pt-6 text-sm sm:flex-row">
          <p>© {new Date().getFullYear()} KashmirVale. All rights reserved.</p>
          <a
            href="https://franckpros.web.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 font-semibold"
          >
            Built by FJM{" "}
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
          </a>
        </div>
      </div>
    </footer>
  );
}
