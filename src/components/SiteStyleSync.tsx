import { useEffect } from "react";
import { useSectionStyles } from "@/lib/site-content";

const colorPattern = /^(#[0-9a-fA-F]{6}|oklch\([\d.]+\s+[\d.]+\s+[\d.]+\))$/;

/**
 * Values that were the defaults of the previous teal/gold theme. If an admin
 * saved the styles form without changing them, they are stored in the DB —
 * treat them as "not set" so the new yellow/navy brand theme shows through.
 */
const legacyDefaults = new Set([
  "oklch(0.46 0.09 195)",
  "oklch(0.93 0.04 160)",
  "oklch(0.78 0.13 75)",
  "oklch(0.28 0.06 210)",
  "oklch(0.4 0.09 195)",
]);
const legacyFonts = new Set(["Nunito Sans"]);

const isCustomColor = (v?: string) => !!v && colorPattern.test(v) && !legacyDefaults.has(v);

export function SiteStyleSync() {
  const { data } = useSectionStyles();
  useEffect(() => {
    const root = document.documentElement;
    const setOrClear = (prop: string, value?: string) => {
      if (isCustomColor(value)) root.style.setProperty(prop, value!);
      else root.style.removeProperty(prop);
    };
    setOrClear("--primary", data.primary_color);
    setOrClear("--accent", data.accent_color);
    setOrClear("--gold", data.gold_color);
    setOrClear("--gradient-start", data.gradient_start);
    setOrClear("--gradient-end", data.gradient_end);
    root.style.setProperty(
      "--hero-overlay-opacity",
      String(Math.max(0, Math.min(100, data.hero_overlay_opacity)) / 100),
    );
    root.style.setProperty(
      "--card-overlay-opacity",
      `${Math.max(0, Math.min(100, data.card_overlay_opacity))}%`,
    );
    root.style.setProperty(
      "--hero-gradient-opacity",
      String(Math.max(0, Math.min(100, data.hero_gradient_opacity)) / 100),
    );
    root.style.setProperty(
      "--planner-gradient-opacity",
      `${Math.max(0, Math.min(100, data.planner_gradient_opacity))}%`,
    );
    root.style.setProperty(
      "--packages-gradient-opacity",
      `${Math.max(0, Math.min(100, data.packages_gradient_opacity))}%`,
    );
    root.style.setProperty(
      "--cta-gradient-opacity",
      `${Math.max(0, Math.min(100, data.cta_gradient_opacity))}%`,
    );
    const safeFonts = new Set([
      "Cabinet Grotesk",
      "Manrope",
      "Nunito Sans",
      "Playfair Display",
      "Arial",
      "Georgia",
      "system-ui",
    ]);
    const pick = (f: string, fallback: string) =>
      safeFonts.has(f) && !legacyFonts.has(f) ? f : fallback;
    root.style.setProperty(
      "--font-display",
      `"${pick(data.heading_font, "Cabinet Grotesk")}", "Manrope", system-ui, sans-serif`,
    );
    root.style.setProperty(
      "--font-sans",
      `"${pick(data.body_font, "Manrope")}", ui-sans-serif, system-ui, sans-serif`,
    );
  }, [data]);
  return null;
}
