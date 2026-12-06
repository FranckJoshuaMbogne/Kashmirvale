import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Check as CheckIcon, EyeOff, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  adminCreateReview,
  adminDeleteReview,
  adminListReviews,
  adminUpdateReview,
  type AdminReview,
} from "@/lib/admin-content.functions";
import {
  defaultContact,
  defaultFaq,
  defaultSectionStyles,
  sampleReviews,
  type Contact,
  type Faq,
  type SectionStyles,
} from "@/lib/catalog";
import {
  contentKeys,
  defaultPackages,
  defaultSocial,
  saveConfig,
  useContact,
  useDestinations,
  useFaq,
  usePackages,
  useSectionStyles,
  useSocialLinks,
  type SocialLinks,
  type TravelPackage,
} from "@/lib/site-content";
import { formatINR } from "@/lib/products";
import {
  Area,
  Btn,
  Check,
  Editor,
  Media,
  PageHeader,
  Pill,
  Section,
  Select,
  Tags,
  Text,
} from "./kit";

function useSaver(key: string) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  return {
    busy,
    async save(value: unknown, msg = "Saved — live on the website") {
      setBusy(true);
      try {
        await saveConfig(key, value);
        await qc.invalidateQueries({ queryKey: ["site_config", key] });
        toast.success(msg);
      } catch (e) {
        toast.error((e as Error).message || "Could not save");
      } finally {
        setBusy(false);
      }
    },
  };
}

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5 space-y-6">{children}</div>
    </section>
  );
}

/* ----------------------------------------------------------------- homepage */

export function HomepageEditor() {
  const { data } = useSectionStyles();
  const [s, setS] = useState<SectionStyles>(data);
  const saver = useSaver(contentKeys.styles);
  useEffect(() => setS(data), [data]);
  const set = <K extends keyof SectionStyles>(k: K, v: SectionStyles[K]) =>
    setS((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(s) !== JSON.stringify(data);

  return (
    <>
      <PageHeader
        title="Homepage"
        description="Hero banner (photo or video), section titles, About text and popups. Wrap words in *asterisks* for the italic accent."
        actions={
          <>
            <Btn variant="outline" onClick={() => setS(data)} disabled={!dirty}>
              Discard
            </Btn>
            <Btn onClick={() => saver.save(s)} disabled={!dirty || saver.busy}>
              {saver.busy ? "Saving…" : "Save homepage"}
            </Btn>
          </>
        }
      />
      <div className="grid gap-6">
        <Card
          title="Hero banner"
          description="Use a photo, or a muted looping video (MP4/WebM upload or a YouTube link). The photo is used as the video poster and on slow connections."
        >
          <Section title="Media">
            <Select
              label="Banner type"
              value={s.hero_media || "image"}
              onChange={(v) => set("hero_media", v)}
              options={[
                { value: "image", label: "Photo" },
                { value: "video", label: "Video" },
              ]}
            />
            <div />
            <Media
              label="Photo (also the video poster)"
              value={s.hero_image}
              onChange={(v) => set("hero_image", v)}
              folder="hero"
              className="sm:col-span-2"
            />
            {s.hero_media === "video" && (
              <Media
                label="Video"
                kind="video"
                value={s.hero_video_url}
                onChange={(v) => set("hero_video_url", v)}
                folder="hero"
                className="sm:col-span-2"
              />
            )}
            <Text
              label={`Darkness over the banner · ${s.hero_overlay_opacity}%`}
              type="range"
              value={s.hero_overlay_opacity}
              onChange={(v) => set("hero_overlay_opacity", Number(v))}
            />
          </Section>
          <Section title="Text">
            <Text label="Small badge" value={s.hero_badge} onChange={(v) => set("hero_badge", v)} />
            <Text label="Title" value={s.hero_title} onChange={(v) => set("hero_title", v)} />
            <Text
              label="Italic second line"
              value={s.hero_highlight}
              onChange={(v) => set("hero_highlight", v)}
            />
            <Area
              label="Paragraph"
              rows={2}
              value={s.hero_subtitle}
              onChange={(v) => set("hero_subtitle", v)}
            />
          </Section>
        </Card>

        <Card title="Section titles">
          <Section title="Trips">
            <Text
              label="Top trips title"
              value={s.trips_title}
              onChange={(v) => set("trips_title", v)}
            />
            <Text
              label="Top trips intro"
              value={s.trips_subtitle}
              onChange={(v) => set("trips_subtitle", v)}
            />
            <Text
              label="Traveller types title"
              value={s.themes_title}
              onChange={(v) => set("themes_title", v)}
            />
            <Text
              label="Traveller types intro"
              value={s.themes_subtitle}
              onChange={(v) => set("themes_subtitle", v)}
            />
            <Text
              label="Kashmir destinations title"
              value={s.destinations_title}
              onChange={(v) => set("destinations_title", v)}
            />
            <Text
              label="Kashmir destinations intro"
              value={s.destinations_subtitle}
              onChange={(v) => set("destinations_subtitle", v)}
            />
            <Text
              label="Packages title"
              value={s.packages_title}
              onChange={(v) => set("packages_title", v)}
            />
            <Text
              label="Instagram strip title"
              value={s.instagram_title}
              onChange={(v) => set("instagram_title", v)}
            />
          </Section>
          <Section title="Other sections">
            <Text
              label="Experiences title"
              value={s.experiences_title}
              onChange={(v) => set("experiences_title", v)}
            />
            <Text label="Why us title" value={s.why_title} onChange={(v) => set("why_title", v)} />
            <Text
              label="AI planner title"
              value={s.planner_title}
              onChange={(v) => set("planner_title", v)}
            />
            <Text
              label="Reviews title"
              value={s.reviews_title}
              onChange={(v) => set("reviews_title", v)}
            />
            <Text label="FAQ title" value={s.faq_title} onChange={(v) => set("faq_title", v)} />
            <Text
              label="Enquiry form title"
              value={s.enquiry_title}
              onChange={(v) => set("enquiry_title", v)}
            />
            <Text
              label="Footer call-to-action title"
              value={s.footer_cta_title}
              onChange={(v) => set("footer_cta_title", v)}
            />
            <Text
              label="Footer call-to-action button"
              value={s.footer_cta_button}
              onChange={(v) => set("footer_cta_button", v)}
            />
            <Area
              label="Footer call-to-action text"
              rows={2}
              value={s.footer_cta_subtitle}
              onChange={(v) => set("footer_cta_subtitle", v)}
              className="sm:col-span-2"
            />
          </Section>
        </Card>

        <Card title="About us">
          <Section title="Text" cols={1}>
            <Text label="Title" value={s.about_title} onChange={(v) => set("about_title", v)} />
            <Area label="Paragraph 1" value={s.about_text} onChange={(v) => set("about_text", v)} />
            <Area
              label="Paragraph 2"
              value={s.about_text_2}
              onChange={(v) => set("about_text_2", v)}
            />
          </Section>
        </Card>

        <Card
          title="Popups"
          description="Leads from both popups appear in Enquiries, tagged with their source."
        >
          <Section title="Quote form popup">
            <Check
              label="Show the quote form popup"
              checked={s.popup_enabled}
              onChange={(v) => set("popup_enabled", v)}
            />
            <Text
              label="Show after (seconds)"
              type="number"
              value={s.popup_delay_seconds}
              onChange={(v) => set("popup_delay_seconds", Math.max(1, Number(v) || 5))}
            />
            <Text label="Title" value={s.popup_title} onChange={(v) => set("popup_title", v)} />
            <Text
              label="Text"
              value={s.popup_subtitle}
              onChange={(v) => set("popup_subtitle", v)}
            />
          </Section>
          <Section title="Exit offer (when a visitor is about to leave)">
            <Check
              label="Show the exit offer"
              checked={s.exit_popup_enabled}
              onChange={(v) => set("exit_popup_enabled", v)}
            />
            <Text
              label="Badge"
              value={s.exit_popup_badge}
              onChange={(v) => set("exit_popup_badge", v)}
            />
            <Text
              label="Title"
              value={s.exit_popup_title}
              onChange={(v) => set("exit_popup_title", v)}
              help="Only promise a discount you will honour."
            />
            <Text
              label="Text"
              value={s.exit_popup_subtitle}
              onChange={(v) => set("exit_popup_subtitle", v)}
            />
          </Section>
        </Card>

        <Card title="Look & feel">
          <Section title="Brand colours (leave blank for the default purple & saffron)">
            <Text
              label="Primary colour"
              value={s.primary_color}
              onChange={(v) => set("primary_color", v)}
              placeholder="#6B3FD6"
            />
            <Text
              label="Highlight colour"
              value={s.gold_color}
              onChange={(v) => set("gold_color", v)}
              placeholder="#F6A63A"
            />
            <Select
              label="Heading font"
              value={s.heading_font}
              onChange={(v) => set("heading_font", v)}
              options={["Cabinet Grotesk", "Manrope", "Playfair Display", "Georgia", "system-ui"]}
            />
            <Select
              label="Body font"
              value={s.body_font}
              onChange={(v) => set("body_font", v)}
              options={["Manrope", "Nunito Sans", "Arial", "Georgia", "system-ui"]}
            />
          </Section>
          <div className="flex justify-end">
            <Btn
              variant="ghost"
              onClick={() =>
                window.confirm(
                  "Reset all homepage texts and styles to the defaults? You still need to save.",
                ) && setS(defaultSectionStyles)
              }
            >
              Reset to defaults
            </Btn>
          </div>
        </Card>
      </div>
    </>
  );
}

/* ----------------------------------------------------------------- reviews */

export function ReviewsManager() {
  const list = useServerFn(adminListReviews);
  const create = useServerFn(adminCreateReview);
  const update = useServerFn(adminUpdateReview);
  const remove = useServerFn(adminDeleteReview);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "reviews"], queryFn: () => list() });
  const { data: styles } = useSectionStyles();
  const stylesSaver = useSaver(contentKeys.styles);
  const { data: destinations } = useDestinations();
  const [filter, setFilter] = useState<"all" | "pending" | "live">("all");
  const [draft, setDraft] = useState<(Partial<AdminReview> & { date?: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const reviews = q.data ?? [];
  const shown = reviews.filter(
    (r) => filter === "all" || (filter === "pending" ? !r.approved : r.approved),
  );
  const live = reviews.filter((r) => r.approved);
  const avg = live.length ? live.reduce((n, r) => n + r.rating, 0) / live.length : 0;
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin", "reviews"] });

  async function act(fn: () => Promise<unknown>, msg: string) {
    try {
      await fn();
      toast.success(msg);
      await refresh();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function saveDraft() {
    if (!draft) return;
    const payload = {
      author_name: draft.author_name ?? "",
      destination: draft.destination ?? "",
      rating: draft.rating ?? 5,
      comment: draft.comment ?? "",
      approved: draft.approved ?? true,
      ...(draft.date ? { created_at: new Date(draft.date).toISOString() } : {}),
    };
    setBusy(true);
    try {
      if (draft.id) await update({ data: { id: draft.id, patch: payload } });
      else await create({ data: payload });
      toast.success(draft.id ? "Review updated" : "Review added");
      setDraft(null);
      await refresh();
    } catch (e) {
      toast.error(
        (e as Error).message.includes("too_small")
          ? "Name and a review of at least 5 characters are required."
          : (e as Error).message,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Reviews"
        description="Approve reviews written on the site, or add reviews customers sent you (Google, WhatsApp, email) — with their permission."
        actions={
          <Btn onClick={() => setDraft({ rating: 5, approved: true })}>
            <Plus className="size-4" /> Add a review
          </Btn>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <Kpi label="Live reviews" value={live.length} />
        <Kpi label="Waiting for approval" value={reviews.length - live.length} />
        <Kpi label="Average rating" value={avg ? `${avg.toFixed(1)} ★` : "—"} />
        <div className="rounded-2xl border border-border bg-card p-4">
          <Check
            label="Show sample reviews"
            help={`Labelled “Sample”, only while there are fewer than 3 live reviews (${sampleReviews.length} samples).`}
            checked={styles.show_sample_reviews}
            onChange={(v) =>
              stylesSaver.save(
                { ...styles, show_sample_reviews: v },
                v ? "Sample reviews on" : "Sample reviews hidden",
              )
            }
          />
        </div>
      </div>
      <div className="mb-4 flex gap-1.5">
        {(["all", "pending", "live"] as const).map((f) => (
          <button
            key={f}
            data-active={filter === f}
            onClick={() => setFilter(f)}
            className="chip py-1.5 text-xs capitalize"
          >
            {f === "pending" ? "Waiting" : f}
          </button>
        ))}
      </div>
      {q.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading reviews…</p>
      ) : q.isError ? (
        <p className="text-sm text-destructive">{(q.error as Error).message}</p>
      ) : !shown.length ? (
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No reviews here yet.
        </p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {shown.map((r) => (
            <article key={r.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {r.author_name}{" "}
                    {r.destination && (
                      <span className="font-normal text-muted-foreground">· {r.destination}</span>
                    )}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={`size-3.5 ${i < r.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"}`}
                      />
                    ))}
                    <span className="ml-1">
                      {new Date(r.created_at).toLocaleDateString("en-IN")}
                    </span>
                  </p>
                </div>
                {r.approved ? <Pill tone="green">Live</Pill> : <Pill tone="amber">Waiting</Pill>}
              </div>
              <p className="mt-3 text-sm leading-relaxed">“{r.comment}”</p>
              <div className="mt-4 flex flex-wrap gap-1">
                {r.approved ? (
                  <Btn
                    variant="outline"
                    className="py-1.5 text-xs"
                    onClick={() =>
                      act(
                        () => update({ data: { id: r.id, patch: { approved: false } } }),
                        "Hidden from the site",
                      )
                    }
                  >
                    <EyeOff className="size-3.5" /> Hide
                  </Btn>
                ) : (
                  <Btn
                    className="py-1.5 text-xs"
                    onClick={() =>
                      act(
                        () => update({ data: { id: r.id, patch: { approved: true } } }),
                        "Approved — now live",
                      )
                    }
                  >
                    <CheckIcon className="size-3.5" /> Approve
                  </Btn>
                )}
                <Btn
                  variant="ghost"
                  className="py-1.5 text-xs"
                  onClick={() =>
                    setDraft({
                      ...r,
                      destination: r.destination ?? "",
                      date: r.created_at.slice(0, 10),
                    })
                  }
                >
                  <Pencil className="size-3.5" /> Edit
                </Btn>
                <Btn
                  variant="danger"
                  className="py-1.5 text-xs"
                  onClick={() =>
                    window.confirm("Delete this review?") &&
                    act(() => remove({ data: { id: r.id } }), "Review deleted")
                  }
                >
                  <Trash2 className="size-3.5" /> Delete
                </Btn>
              </div>
            </article>
          ))}
        </div>
      )}

      <Editor
        open={Boolean(draft)}
        onOpenChange={(o) => !o && setDraft(null)}
        title={draft?.id ? "Edit review" : "Add a customer review"}
        description="Only publish real reviews from real customers, with their permission."
        footer={
          <>
            <Btn variant="ghost" onClick={() => setDraft(null)}>
              Cancel
            </Btn>
            <Btn onClick={saveDraft} disabled={busy}>
              {busy ? "Saving…" : "Save review"}
            </Btn>
          </>
        }
      >
        {draft && (
          <Section title="Review">
            <Text
              label="Customer name"
              value={draft.author_name}
              onChange={(v) => setDraft({ ...draft, author_name: v })}
            />
            <Field2 label="Trip / place">
              <input
                list="kv-places"
                value={draft.destination ?? ""}
                onChange={(e) => setDraft({ ...draft, destination: e.target.value })}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              />
              <datalist id="kv-places">
                {destinations.map((d) => (
                  <option key={d.slug} value={d.name} />
                ))}
              </datalist>
            </Field2>
            <Select
              label="Rating"
              value={String(draft.rating ?? 5)}
              onChange={(v) => setDraft({ ...draft, rating: Number(v) })}
              options={["5", "4", "3", "2", "1"].map((n) => ({
                value: n,
                label: `${n} star${n === "1" ? "" : "s"}`,
              }))}
            />
            <Text
              label="Date of review"
              type="date"
              value={draft.date}
              onChange={(v) => setDraft({ ...draft, date: v })}
            />
            <Area
              label="Review text"
              value={draft.comment}
              onChange={(v) => setDraft({ ...draft, comment: v })}
              className="sm:col-span-2"
            />
            <Check
              label="Publish now"
              checked={draft.approved ?? true}
              onChange={(v) => setDraft({ ...draft, approved: v })}
            />
          </Section>
        )}
      </Editor>
    </>
  );
}

function Field2({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

export function Kpi({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs">{hint}</p>}
    </div>
  );
}

/* --------------------------------------------------------- packages & FAQ */

export function PackagesFaqEditor() {
  const { data: pk } = usePackages();
  const { data: fq } = useFaq();
  const [packages, setPackages] = useState<TravelPackage[]>(pk);
  const [faq, setFaq] = useState<Faq[]>(fq);
  const pSaver = useSaver(contentKeys.packages);
  const fSaver = useSaver(contentKeys.faq);
  useEffect(() => setPackages(pk), [pk]);
  useEffect(() => setFaq(fq), [fq]);
  const setP = (i: number, patch: Partial<TravelPackage>) =>
    setPackages((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const setF = (i: number, patch: Partial<Faq>) =>
    setFaq((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <>
      <PageHeader
        title="Packages & FAQ"
        description="Kashmir packages shown on the homepage, and the questions in the FAQ."
      />
      <div className="grid gap-6">
        <Card title="Kashmir packages">
          {packages.map((p, i) => (
            <div
              key={p.id}
              className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-[1fr_10rem_10rem_auto]"
            >
              <Text label="Name" value={p.name} onChange={(v) => setP(i, { name: v })} />
              <Text
                label="Price (₹)"
                type="number"
                value={p.price}
                onChange={(v) => setP(i, { price: Number(v) || 0 })}
              />
              <Text label="Unit" value={p.unit} onChange={(v) => setP(i, { unit: v })} />
              <div className="flex items-end gap-2 pb-1">
                <Check
                  label="Featured"
                  checked={p.featured}
                  onChange={(v) => setP(i, { featured: v })}
                />
              </div>
              <Tags
                label="Inclusions (first one shows on the photo, e.g. “4 nights stay”)"
                value={p.features}
                onChange={(v) => setP(i, { features: v })}
                className="sm:col-span-3"
              />
              <div className="flex items-end">
                <Btn
                  variant="danger"
                  onClick={() => setPackages((l) => l.filter((_, j) => j !== i))}
                >
                  <Trash2 className="size-4" />
                </Btn>
              </div>
            </div>
          ))}
          <div className="flex justify-between">
            <Btn
              variant="outline"
              onClick={() =>
                setPackages((l) => [
                  ...l,
                  {
                    id: `pkg-${Date.now().toString(36)}`,
                    name: "New package",
                    price: 0,
                    unit: "per person",
                    features: [],
                    featured: false,
                  },
                ])
              }
            >
              <Plus className="size-4" /> Add package
            </Btn>
            <div className="flex gap-2">
              <Btn variant="ghost" onClick={() => setPackages(defaultPackages)}>
                Reset
              </Btn>
              <Btn onClick={() => pSaver.save(packages)} disabled={pSaver.busy}>
                Save packages
              </Btn>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Prices: {packages.map((p) => `${p.name} ${formatINR(p.price)}`).join(" · ")}
          </p>
        </Card>

        <Card title="Frequently asked questions">
          {faq.map((f, i) => (
            <div key={i} className="grid gap-2 rounded-xl border border-border p-4">
              <Text label={`Question ${i + 1}`} value={f.q} onChange={(v) => setF(i, { q: v })} />
              <Area label="Answer" rows={2} value={f.a} onChange={(v) => setF(i, { a: v })} />
              <div className="flex justify-end gap-1">
                <Btn
                  variant="ghost"
                  disabled={i === 0}
                  onClick={() =>
                    setFaq((l) => {
                      const n = [...l];
                      [n[i - 1], n[i]] = [n[i], n[i - 1]];
                      return n;
                    })
                  }
                >
                  ↑
                </Btn>
                <Btn
                  variant="ghost"
                  disabled={i === faq.length - 1}
                  onClick={() =>
                    setFaq((l) => {
                      const n = [...l];
                      [n[i + 1], n[i]] = [n[i], n[i + 1]];
                      return n;
                    })
                  }
                >
                  ↓
                </Btn>
                <Btn variant="danger" onClick={() => setFaq((l) => l.filter((_, j) => j !== i))}>
                  <Trash2 className="size-4" />
                </Btn>
              </div>
            </div>
          ))}
          <div className="flex justify-between">
            <Btn variant="outline" onClick={() => setFaq((l) => [...l, { q: "", a: "" }])}>
              <Plus className="size-4" /> Add question
            </Btn>
            <div className="flex gap-2">
              <Btn variant="ghost" onClick={() => setFaq(defaultFaq)}>
                Reset
              </Btn>
              <Btn
                onClick={() => fSaver.save(faq.filter((f) => f.q.trim()))}
                disabled={fSaver.busy}
              >
                Save FAQ
              </Btn>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

/* ------------------------------------------------------- contact & social */

export function ContactSocialEditor() {
  const { data: c0 } = useContact();
  const { data: s0 } = useSocialLinks();
  const [contact, setContact] = useState<Contact>(c0);
  const [social, setSocial] = useState<SocialLinks>(s0);
  const cSaver = useSaver(contentKeys.contact);
  const sSaver = useSaver("social_links");
  useEffect(() => setContact(c0), [c0]);
  useEffect(() => setSocial(s0), [s0]);
  return (
    <div className="grid gap-6">
      <Card
        title="Contact details"
        description="Turns on the WhatsApp and Call buttons across the site, the footer tiles and the floating WhatsApp button."
      >
        <Section title="Contact">
          <Text
            label="WhatsApp number (with country code)"
            value={contact.whatsapp}
            onChange={(v) => setContact({ ...contact, whatsapp: v })}
            placeholder="+91 98xxxxxxxx"
          />
          <Text
            label="Phone number"
            value={contact.phone}
            onChange={(v) => setContact({ ...contact, phone: v })}
            placeholder="+91 98xxxxxxxx"
          />
          <Text
            label="Email"
            type="email"
            value={contact.email}
            onChange={(v) => setContact({ ...contact, email: v })}
            placeholder="hello@yourdomain.com"
          />
        </Section>
        <div className="flex justify-end gap-2">
          <Btn variant="ghost" onClick={() => setContact(defaultContact)}>
            Clear
          </Btn>
          <Btn onClick={() => cSaver.save(contact)} disabled={cSaver.busy}>
            Save contact
          </Btn>
        </div>
      </Card>
      <Card title="Social media">
        <Section title="Links">
          {(Object.keys(defaultSocial) as (keyof SocialLinks)[]).map((k) => (
            <Text
              key={k}
              label={k[0].toUpperCase() + k.slice(1)}
              value={social[k]}
              onChange={(v) => setSocial({ ...social, [k]: v })}
              placeholder="https://"
            />
          ))}
        </Section>
        <div className="flex justify-end">
          <Btn onClick={() => sSaver.save(social)} disabled={sSaver.busy}>
            Save social links
          </Btn>
        </div>
      </Card>
    </div>
  );
}
