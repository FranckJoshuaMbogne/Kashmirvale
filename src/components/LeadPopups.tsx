import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Gift, Sparkles } from "lucide-react";
import { Toaster, toast } from "sonner";
import { z } from "zod";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AccentText } from "@/components/brand/SectionHeading";
import { supabase } from "@/integrations/supabase/client";
import { regionOf, regions } from "@/lib/catalog";
import { useDestinations, useSectionStyles } from "@/lib/site-content";

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const hiddenOn = [
  "/admin",
  "/super-admin",
  "/dashboard",
  "/auth",
  "/checkout",
  "/chat",
  "/reset-password",
];
const KEYS = {
  lead: "kv_lead_popup_seen",
  exit: "kv_exit_popup_seen",
  submitted: "kv_lead_submitted",
};

const ss = {
  get: (k: string) => {
    try {
      return sessionStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string) => {
    try {
      sessionStorage.setItem(k, "1");
    } catch {
      /* storage unavailable */
    }
  },
};

const leadSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number"),
  category: z.string().max(40),
  place: z.string().max(100),
  month: z.string().max(30),
});

function LeadForm({ source, cta, onDone }: { source: string; cta: string; onDone: () => void }) {
  const { data: destinations } = useDestinations();
  const [category, setCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const places = destinations.filter((d) => regionOf(d) === category);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const parsed = leadSchema.safeParse({
      name: f.get("name"),
      phone: String(f.get("phone") ?? "")
        .replace(/\D/g, "")
        .slice(-10),
      category: f.get("category") ?? "",
      place: f.get("place") ?? "",
      month: f.get("month") ?? "",
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please check the form.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("enquiries").insert({
      name: parsed.data.name,
      phone: `+91${parsed.data.phone}`,
      destination: parsed.data.place || parsed.data.category || null,
      travel_month: parsed.data.month || null,
      message: `[${source}] Category: ${parsed.data.category || "—"}`,
    } as never);
    setBusy(false);
    if (error) {
      toast.error("Sorry, we couldn't send that. Please try again.");
      return;
    }
    ss.set(KEYS.submitted);
    toast.success("Thanks! Our team will reach out on WhatsApp shortly.");
    onDone();
  }

  const field = "mt-1 block h-11 w-full rounded-xl border border-input bg-background px-3 text-sm";
  return (
    <form onSubmit={submit} className="mt-5 grid gap-3">
      <label className="text-sm font-medium">
        Your name
        <input
          name="name"
          required
          maxLength={100}
          placeholder="e.g. Aarav"
          className={field}
          autoComplete="name"
        />
      </label>
      <label className="text-sm font-medium">
        Mobile number
        <span className="mt-1 flex h-11 overflow-hidden rounded-xl border border-input bg-background">
          <span className="flex items-center border-r border-input px-3 text-sm text-muted-foreground">
            +91
          </span>
          <input
            name="phone"
            required
            inputMode="numeric"
            maxLength={14}
            placeholder="10-digit mobile"
            className="w-full bg-transparent px-3 text-sm outline-none"
            autoComplete="tel-national"
          />
        </span>
      </label>
      <label className="text-sm font-medium">
        Trip category
        <select
          name="category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={field}
        >
          <option value="">Pick a category</option>
          {regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm font-medium">
          Place
          <select name="place" disabled={!category} className={`${field} disabled:opacity-60`}>
            <option value="">{category ? "Any" : "Select category first"}</option>
            {places.map((d) => (
              <option key={d.slug} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Month
          <select name="month" className={field}>
            <option value="">Pick one</option>
            {months.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
      </div>
      <button
        type="submit"
        disabled={busy}
        className="btn-brand mt-1 h-12 w-full text-base disabled:opacity-60"
      >
        {busy ? "Sending…" : cta}
      </button>
      <p className="text-center text-xs text-muted-foreground">
        We never share your details. No spam.
      </p>
    </form>
  );
}

/**
 * Two popups, both editable in Admin → Website content:
 *  1. a lead form that opens after `popup_delay_seconds` (default 5 s), once per session;
 *  2. a discount offer when the visitor is about to leave (exit intent), once per session.
 */
export function LeadPopups() {
  const { data: s } = useSectionStyles();
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const [open, setOpen] = useState<null | "lead" | "exit">(null);
  const openRef = useRef(open);
  openRef.current = open;
  const hidden = hiddenOn.some((p) => pathname.startsWith(p));

  // 1. Timed lead form
  useEffect(() => {
    if (hidden || !s.popup_enabled || ss.get(KEYS.lead) || ss.get(KEYS.submitted)) return;
    const t = window.setTimeout(
      () => {
        if (openRef.current) return;
        ss.set(KEYS.lead);
        setOpen("lead");
      },
      Math.max(1, Number(s.popup_delay_seconds) || 5) * 1000,
    );
    return () => window.clearTimeout(t);
  }, [hidden, s.popup_enabled, s.popup_delay_seconds]);

  // 2. Exit intent — cursor leaves through the top of the window (desktop),
  //    or a fast scroll back up after reading part of the page (touch devices).
  useEffect(() => {
    if (hidden || !s.exit_popup_enabled) return;
    const armedAt = Date.now();
    const trigger = () => {
      if (openRef.current || ss.get(KEYS.exit) || ss.get(KEYS.submitted)) return;
      if (Date.now() - armedAt < 4000) return;
      ss.set(KEYS.exit);
      setOpen("exit");
    };
    const onMouseOut = (e: MouseEvent) => {
      if (!e.relatedTarget && e.clientY <= 0) trigger();
    };
    let lastY = window.scrollY;
    let lastT = Date.now();
    let maxY = 0;
    const onScroll = () => {
      const y = window.scrollY;
      const now = Date.now();
      maxY = Math.max(maxY, y);
      const speed = (lastY - y) / Math.max(1, now - lastT); // px per ms, upward positive
      if (
        window.matchMedia("(pointer: coarse)").matches &&
        maxY > window.innerHeight * 1.5 &&
        speed > 2.5
      )
        trigger();
      lastY = y;
      lastT = now;
    };
    document.addEventListener("mouseout", onMouseOut);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("mouseout", onMouseOut);
      window.removeEventListener("scroll", onScroll);
    };
  }, [hidden, s.exit_popup_enabled]);

  if (hidden) return null;

  return (
    <>
      {/* The home page renders its own Toaster; other public pages need one for the form feedback. */}
      {pathname !== "/" && <Toaster position="top-center" richColors />}
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-[1.5rem] p-6 sm:max-w-md sm:p-7">
          {open === "exit" ? (
            <>
              <p className="inline-flex w-fit items-center gap-2 rounded-full bg-saffron/20 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-ink dark:text-saffron">
                <Gift className="size-3.5" /> {s.exit_popup_badge}
              </p>
              <DialogTitle className="mt-2 text-2xl font-bold leading-tight">
                <AccentText text={s.exit_popup_title} />
              </DialogTitle>
              <DialogDescription>{s.exit_popup_subtitle}</DialogDescription>
              <LeadForm
                source="Exit offer popup"
                cta="Claim my offer"
                onDone={() => setOpen(null)}
              />
            </>
          ) : (
            <>
              <p className="eyebrow inline-flex w-fit items-center gap-1.5">
                <Sparkles className="size-3.5" /> Plan with a local
              </p>
              <DialogTitle className="mt-2 text-2xl font-bold leading-tight">
                <AccentText text={s.popup_title} />
              </DialogTitle>
              <DialogDescription>{s.popup_subtitle}</DialogDescription>
              <LeadForm source="Lead popup" cta="Send me a quote" onDone={() => setOpen(null)} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
