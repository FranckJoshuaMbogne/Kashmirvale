import { useMemo, useState, type ReactNode } from "react";
import { Copy, Eye, EyeOff, ExternalLink, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  defaultDestinations,
  defaultExperiences,
  experienceSlug,
  regionOf,
  regions,
  resolveImage,
  tripThemes,
  destinationFilters,
  type Destination,
  type Experience,
  type Region,
} from "@/lib/catalog";
import {
  formatINR,
  mergeProductsForAdmin,
  products as builtInProducts,
  type Product,
} from "@/lib/products";
import { contentKeys } from "@/lib/site-content";
import {
  Area,
  Btn,
  Check,
  Editor,
  Media,
  PageHeader,
  Pill,
  Rows,
  Section,
  Select,
  Tags,
  Text,
  slugify,
  useAdminList,
} from "./kit";

/* ---------------------------------------------------------------- shared table */

type RowItem = {
  key: string;
  image: string;
  title: string;
  subtitle: string;
  price: string;
  hidden: boolean;
  builtIn: boolean;
  badges?: ReactNode;
  href: string;
};

function CatalogTable({
  rows,
  onEdit,
  onDuplicate,
  onToggle,
  onDelete,
  empty,
}: {
  rows: RowItem[];
  onEdit: (k: string) => void;
  onDuplicate: (k: string) => void;
  onToggle: (k: string) => void;
  onDelete: (k: string) => void;
  empty: string;
}) {
  if (!rows.length)
    return (
      <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        {empty}
      </p>
    );
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-4 py-3">Item</th>
            <th className="hidden px-4 py-3 md:table-cell">Details</th>
            <th className="px-4 py-3">Price</th>
            <th className="hidden px-4 py-3 sm:table-cell">Status</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => (
            <tr key={r.key} className={r.hidden ? "opacity-60" : ""}>
              <td className="px-4 py-3">
                <button onClick={() => onEdit(r.key)} className="flex items-center gap-3 text-left">
                  <img
                    src={r.image}
                    alt=""
                    className="size-12 shrink-0 rounded-lg bg-muted object-cover"
                    loading="lazy"
                  />
                  <span>
                    <span className="block font-semibold hover:text-link">{r.title}</span>
                    <span className="block text-xs text-muted-foreground">{r.subtitle}</span>
                  </span>
                </button>
              </td>
              <td className="hidden px-4 py-3 md:table-cell">
                <div className="flex flex-wrap gap-1">{r.badges}</div>
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-semibold">{r.price}</td>
              <td className="hidden px-4 py-3 sm:table-cell">
                {r.hidden ? <Pill tone="amber">Hidden</Pill> : <Pill tone="green">Live</Pill>}
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-0.5">
                  <IconBtn label="Edit" onClick={() => onEdit(r.key)}>
                    <Pencil className="size-4" />
                  </IconBtn>
                  <IconBtn label="Duplicate" onClick={() => onDuplicate(r.key)}>
                    <Copy className="size-4" />
                  </IconBtn>
                  <IconBtn
                    label={r.hidden ? "Show on site" : "Hide from site"}
                    onClick={() => onToggle(r.key)}
                  >
                    {r.hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                  </IconBtn>
                  <a
                    href={r.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Open on site"
                    className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <ExternalLink className="size-4" />
                  </a>
                  <IconBtn label="Delete" onClick={() => onDelete(r.key)} danger>
                    <Trash2 className="size-4" />
                  </IconBtn>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function IconBtn({
  label,
  onClick,
  children,
  danger,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`rounded-lg p-2 hover:bg-muted ${danger ? "text-destructive" : "text-muted-foreground hover:text-foreground"}`}
    >
      {children}
    </button>
  );
}

function Toolbar({
  q,
  setQ,
  filters,
  filter,
  setFilter,
  children,
}: {
  q: string;
  setQ: (v: string) => void;
  filters: string[];
  filter: string;
  setFilter: (v: string) => void;
  children?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search…"
          className="h-10 w-64 rounded-full border border-input bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            data-active={filter === f}
            className="chip py-1.5 text-xs"
          >
            {f}
          </button>
        ))}
      </div>
      <div className="ml-auto">{children}</div>
    </div>
  );
}

/** Shared list logic: edit draft, save list, soft-delete built-ins. */
function useCatalog<T extends { hidden?: boolean; _deleted?: boolean }>(
  key: string,
  defaults: T[],
  keyFn: (x: T) => string,
  label: string,
  merge?: (v: unknown) => T[],
) {
  const { items, save } = useAdminList<T>(key, defaults, keyFn, merge);
  const builtInKeys = useMemo(() => new Set(defaults.map(keyFn)), [defaults, keyFn]);
  const [draft, setDraft] = useState<T | null>(null);
  const [originalKey, setOriginalKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const live = items.filter((x) => !x._deleted);

  async function persist(next: T[], msg: string) {
    setBusy(true);
    try {
      await save(next);
      toast.success(msg);
      return true;
    } catch (e) {
      toast.error((e as Error).message || "Could not save");
      return false;
    } finally {
      setBusy(false);
    }
  }
  const find = (k: string) => items.find((x) => keyFn(x) === k);
  return {
    items: live,
    draft,
    setDraft,
    busy,
    isBuiltIn: (k: string) => builtInKeys.has(k),
    edit: (k: string) => {
      const x = find(k);
      if (x) {
        setDraft(structuredClone(x));
        setOriginalKey(k);
      }
    },
    create: (blank: T) => {
      setDraft(blank);
      setOriginalKey(null);
    },
    duplicate: (k: string, rekey: (x: T) => T) => {
      const x = find(k);
      if (x) {
        setDraft(rekey(structuredClone(x)));
        setOriginalKey(null);
      }
    },
    async saveDraft() {
      if (!draft) return;
      const k = keyFn(draft);
      if (!k) return toast.error("Please fill in the name / link first.");
      if (originalKey !== k && items.some((x) => keyFn(x) === k && !x._deleted))
        return toast.error("Another item already uses this link (slug). Change it.");
      const next = originalKey
        ? items.map((x) => (keyFn(x) === originalKey ? draft : x))
        : [...items.filter((x) => keyFn(x) !== k), draft];
      if (await persist(next, `${label} saved`)) setDraft(null);
    },
    async toggle(k: string) {
      const x = find(k);
      if (!x) return;
      await persist(
        items.map((y) => (keyFn(y) === k ? { ...y, hidden: !y.hidden } : y)),
        x.hidden ? "Now visible on the site" : "Hidden from the site",
      );
    },
    async remove(k: string) {
      if (
        !window.confirm(`Delete this ${label.toLowerCase()}? This can't be undone from the admin.`)
      )
        return;
      // Built-ins are kept with a _deleted marker so they don't come back on the next release.
      const next = builtInKeys.has(k)
        ? items.map((x) => (keyFn(x) === k ? { ...x, _deleted: true } : x))
        : items.filter((x) => keyFn(x) !== k);
      await persist(next, `${label} deleted`);
    },
  };
}

/* ------------------------------------------------------------ destinations */

const destKey = (d: Destination) => d.slug;

export function DestinationsManager() {
  const c = useCatalog<Destination>(
    contentKeys.destinations,
    defaultDestinations,
    destKey,
    "Destination",
  );
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("All");
  const rows = c.items
    .filter((d) => filter === "All" || regionOf(d) === filter)
    .filter(
      (d) => !q || `${d.name} ${d.tag} ${d.location ?? ""}`.toLowerCase().includes(q.toLowerCase()),
    )
    .map<RowItem>((d) => ({
      key: d.slug,
      image: resolveImage(d.image),
      title: d.name,
      subtitle: `${d.location ?? d.tag} · ${d.duration}`,
      price: d.price > 0 ? `${formatINR(d.price)} ${d.priceUnit ?? "/ day"}` : "Ask us",
      hidden: Boolean(d.hidden),
      builtIn: c.isBuiltIn(d.slug),
      badges: (
        <>
          <Pill tone="purple">{regionOf(d)}</Pill>
          {(d.themes ?? []).slice(0, 2).map((t) => (
            <Pill key={t}>{t}</Pill>
          ))}
        </>
      ),
      href: `/destinations/${d.slug}`,
    }));
  const blank: Destination = {
    slug: "",
    name: "",
    tag: "",
    filter: "Domestic",
    region: "Domestic",
    image: "",
    desc: "",
    price: 0,
    priceUnit: "/ person",
    bestSeason: "",
    duration: "",
    overview: "",
    highlights: [],
    included: [],
    notIncluded: [],
    goodToKnow: "",
    themes: [],
    itinerary: [],
  };
  const d = c.draft;
  const set = (patch: Partial<Destination>) => c.setDraft((x) => (x ? { ...x, ...patch } : x));

  return (
    <>
      <PageHeader
        title="Destinations & trips"
        description={`${c.items.length} trips across Kashmir, India, international and pilgrimages. Changes go live as soon as you save.`}
        actions={
          <Btn onClick={() => c.create(blank)}>
            <Plus className="size-4" /> New destination
          </Btn>
        }
      />
      <Toolbar
        q={q}
        setQ={setQ}
        filters={["All", ...regions]}
        filter={filter}
        setFilter={setFilter}
      />
      <CatalogTable
        rows={rows}
        empty="No destinations match."
        onEdit={c.edit}
        onToggle={c.toggle}
        onDelete={c.remove}
        onDuplicate={(k) =>
          c.duplicate(k, (x) => ({
            ...x,
            slug: `${x.slug}-copy`,
            name: `${x.name} (copy)`,
            hidden: true,
          }))
        }
      />
      <Editor
        open={Boolean(d)}
        onOpenChange={(o) => !o && c.setDraft(null)}
        title={d?.name ? `Edit ${d.name}` : "New destination"}
        description="Everything on the destination page and its cards."
        footer={
          <>
            <Btn variant="ghost" onClick={() => c.setDraft(null)}>
              Cancel
            </Btn>
            <Btn onClick={c.saveDraft} disabled={c.busy}>
              {c.busy ? "Saving…" : "Save destination"}
            </Btn>
          </>
        }
      >
        {d && (
          <>
            <Section title="Basics">
              <Text
                label="Name"
                value={d.name}
                onChange={(v) =>
                  set({
                    name: v,
                    ...(c.isBuiltIn(d.slug)
                      ? {}
                      : { slug: d.slug && d.slug !== slugify(d.name) ? d.slug : slugify(v) }),
                  })
                }
              />
              <Text
                label="Page link (slug)"
                value={d.slug}
                onChange={(v) => set({ slug: slugify(v) })}
                help={
                  c.isBuiltIn(d.slug)
                    ? "Built-in trip — the link can't change."
                    : `/destinations/${d.slug || "…"}`
                }
              />
              <Select
                label="Region"
                value={d.region ?? "Kashmir"}
                onChange={(v) =>
                  set({
                    region: v as Region,
                    filter:
                      v === "Kashmir"
                        ? destinationFilters.includes(d.filter) && d.filter !== "All places"
                          ? d.filter
                          : "Valleys & meadows"
                        : v,
                  })
                }
                options={regions}
              />
              {(d.region ?? "Kashmir") === "Kashmir" ? (
                <Select
                  label="Kashmir category"
                  value={d.filter}
                  onChange={(v) => set({ filter: v })}
                  options={destinationFilters.filter((f) => f !== "All places")}
                />
              ) : (
                <Text
                  label="Location (state / country)"
                  value={d.location}
                  onChange={(v) => set({ location: v })}
                  placeholder="e.g. Karnataka"
                />
              )}
              <Text
                label="Card tag"
                value={d.tag}
                onChange={(v) => set({ tag: v })}
                placeholder="e.g. Karnataka · Beaches"
              />
              <Tags
                label="Themes"
                value={d.themes}
                onChange={(v) => set({ themes: v })}
                suggestions={tripThemes}
              />
              <Check
                label="Hidden (draft)"
                help="Hidden trips don't show on the website."
                checked={Boolean(d.hidden)}
                onChange={(v) => set({ hidden: v })}
              />
            </Section>
            <Section title="Photo" cols={1}>
              <Media
                label="Main photo"
                value={d.image}
                onChange={(v) => set({ image: v })}
                folder="destinations"
              />
            </Section>
            <Section title="Price & timing">
              <Text
                label="Price (₹) — 0 shows “Ask us”"
                type="number"
                value={d.price}
                onChange={(v) => set({ price: Number(v) || 0 })}
              />
              <Select
                label="Price unit"
                value={d.priceUnit ?? "/ day"}
                onChange={(v) => set({ priceUnit: v })}
                options={["/ day", "/ person", "/ couple", "/ group"]}
              />
              <Text
                label="Duration"
                value={d.duration}
                onChange={(v) => set({ duration: v })}
                placeholder="4 Nights / 5 Days"
              />
              <Text
                label="Best time to visit"
                value={d.bestSeason}
                onChange={(v) => set({ bestSeason: v })}
              />
              <Text
                label="Ideal for"
                value={d.idealFor}
                onChange={(v) => set({ idealFor: v })}
                placeholder="Couples & honeymooners"
              />
            </Section>
            <Section title="Description" cols={1}>
              <Area
                label="Card description (1–2 lines)"
                rows={2}
                value={d.desc}
                onChange={(v) => set({ desc: v })}
              />
              <Area
                label="About this trip"
                value={d.overview}
                onChange={(v) => set({ overview: v })}
              />
              <Tags
                label="Highlights"
                value={d.highlights}
                onChange={(v) => set({ highlights: v })}
              />
            </Section>
            <Section title="Itinerary" cols={1}>
              <Rows
                label="Day by day (leave empty for Kashmir day trips — highlights become stops)"
                value={d.itinerary}
                onChange={(v) => set({ itinerary: v })}
                titleLabel="Day title"
                descLabel="What happens that day"
                addLabel="Add day"
              />
            </Section>
            <Section title="Inclusions">
              <Tags label="Included" value={d.included} onChange={(v) => set({ included: v })} />
              <Tags
                label="Not included"
                value={d.notIncluded}
                onChange={(v) => set({ notIncluded: v })}
              />
              <Area
                label="Good to know"
                rows={2}
                value={d.goodToKnow}
                onChange={(v) => set({ goodToKnow: v })}
                className="sm:col-span-2"
              />
            </Section>
          </>
        )}
      </Editor>
    </>
  );
}

/* ------------------------------------------------------------- experiences */

const expKey = (x: Experience) => x.id;
const icons = ["ship", "snow", "food", "crown", "flame", "sparkle", "craft", "mountain", "camera"];

export function ExperiencesManager() {
  const c = useCatalog<Experience>(
    contentKeys.experiences,
    defaultExperiences,
    expKey,
    "Experience",
  );
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("All");
  const cats = Array.from(new Set(c.items.map((x) => x.category)));
  const rows = c.items
    .filter((x) => filter === "All" || x.category === filter)
    .filter((x) => !q || `${x.name} ${x.desc}`.toLowerCase().includes(q.toLowerCase()))
    .map<RowItem>((x) => ({
      key: x.id,
      image: resolveImage(x.image),
      title: x.name,
      subtitle: `${x.location ?? "Kashmir"}${x.duration ? ` · ${x.duration}` : ""}`,
      price: `${formatINR(x.price)} ${x.unit}`,
      hidden: Boolean(x.hidden),
      builtIn: c.isBuiltIn(x.id),
      badges: (
        <>
          <Pill tone="purple">{x.category}</Pill>
          <Pill>{x.badge}</Pill>
        </>
      ),
      href: `/experiences/${experienceSlug(x)}`,
    }));
  const blank: Experience = {
    id: "",
    icon: "sparkle",
    name: "",
    desc: "",
    price: 0,
    unit: "/ person",
    badge: "New",
    category: "Adventure",
    highlights: [],
    included: [],
  };
  const x = c.draft;
  const set = (patch: Partial<Experience>) => c.setDraft((y) => (y ? { ...y, ...patch } : y));

  return (
    <>
      <PageHeader
        title="Experiences"
        description="Add-on activities shown on the home page, each with its own page."
        actions={
          <Btn onClick={() => c.create(blank)}>
            <Plus className="size-4" /> New experience
          </Btn>
        }
      />
      <Toolbar q={q} setQ={setQ} filters={["All", ...cats]} filter={filter} setFilter={setFilter} />
      <CatalogTable
        rows={rows}
        empty="No experiences match."
        onEdit={c.edit}
        onToggle={c.toggle}
        onDelete={c.remove}
        onDuplicate={(k) =>
          c.duplicate(k, (y) => ({
            ...y,
            id: `${y.id}-copy`,
            name: `${y.name} (copy)`,
            hidden: true,
          }))
        }
      />
      <Editor
        open={Boolean(x)}
        onOpenChange={(o) => !o && c.setDraft(null)}
        title={x?.name ? `Edit ${x.name}` : "New experience"}
        footer={
          <>
            <Btn variant="ghost" onClick={() => c.setDraft(null)}>
              Cancel
            </Btn>
            <Btn onClick={c.saveDraft} disabled={c.busy}>
              {c.busy ? "Saving…" : "Save experience"}
            </Btn>
          </>
        }
      >
        {x && (
          <>
            <Section title="Basics">
              <Text
                label="Name"
                value={x.name}
                onChange={(v) =>
                  set({ name: v, ...(c.isBuiltIn(x.id) ? {} : { id: `exp-${slugify(v)}` }) })
                }
              />
              <Text
                label="Page link"
                value={experienceSlug(x)}
                onChange={(v) => !c.isBuiltIn(x.id) && set({ id: `exp-${slugify(v)}` })}
                help={
                  c.isBuiltIn(x.id)
                    ? "Built-in — the link can't change."
                    : `/experiences/${experienceSlug(x) || "…"}`
                }
              />
              <Select
                label="Category"
                value={x.category}
                onChange={(v) => set({ category: v })}
                options={Array.from(new Set(["Adventure", "Food & craft", "Slow travel", ...cats]))}
              />
              <Text
                label="Badge"
                value={x.badge}
                onChange={(v) => set({ badge: v })}
                placeholder="Bestseller"
              />
              <Select
                label="Icon"
                value={x.icon}
                onChange={(v) => set({ icon: v })}
                options={icons}
              />
              <Check
                label="Hidden (draft)"
                checked={Boolean(x.hidden)}
                onChange={(v) => set({ hidden: v })}
              />
            </Section>
            <Section title="Photo" cols={1}>
              <Media
                label="Photo"
                value={x.image}
                onChange={(v) => set({ image: v })}
                folder="experiences"
              />
            </Section>
            <Section title="Price & details">
              <Text
                label="Price (₹)"
                type="number"
                value={x.price}
                onChange={(v) => set({ price: Number(v) || 0 })}
              />
              <Text
                label="Unit"
                value={x.unit}
                onChange={(v) => set({ unit: v })}
                placeholder="/ person"
              />
              <Text label="Location" value={x.location} onChange={(v) => set({ location: v })} />
              <Text label="Duration" value={x.duration} onChange={(v) => set({ duration: v })} />
            </Section>
            <Section title="Description" cols={1}>
              <Area
                label="Card description"
                rows={2}
                value={x.desc}
                onChange={(v) => set({ desc: v })}
              />
              <Area
                label="Detail page text"
                value={x.overview}
                onChange={(v) => set({ overview: v })}
              />
              <Tags
                label="Highlights"
                value={x.highlights}
                onChange={(v) => set({ highlights: v })}
              />
              <Tags label="Included" value={x.included} onChange={(v) => set({ included: v })} />
              <Area
                label="Good to know"
                rows={2}
                value={x.goodToKnow}
                onChange={(v) => set({ goodToKnow: v })}
              />
            </Section>
          </>
        )}
      </Editor>
    </>
  );
}

/* ---------------------------------------------------------------- products */

const prodKey = (p: Product) => p.id;
const googleCats = [
  "Apparel & Accessories > Clothing Accessories > Scarves & Shawls",
  "Apparel & Accessories > Clothing Accessories > Hats",
  "Home & Garden > Decor > Rugs",
  "Home & Garden > Decor > Throw Pillows",
  "Home & Garden > Decor > Decorative Bowls",
  "Home & Garden > Decor > Decorative Jars",
  "Home & Garden > Kitchen & Dining > Tableware > Drinkware",
  "Food, Beverages & Tobacco > Food Items > Seasonings & Spices > Herbs & Spices",
  "Food, Beverages & Tobacco > Beverages > Tea & Infusions",
  "Food, Beverages & Tobacco > Food Items > Nuts & Seeds",
  "Arts & Entertainment > Hobbies & Creative Arts > Arts & Crafts",
];

export function ProductsManager() {
  const c = useCatalog<Product>(contentKeys.products, builtInProducts, prodKey, "Product", (v) =>
    mergeProductsForAdmin(v).map((p) => ({
      ...p,
      hidden: p.hidden ?? p.active === false,
      active: !(p.hidden ?? p.active === false),
    })),
  );
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("All");
  const cats = Array.from(new Set(c.items.map((p) => p.category)));
  const rows = c.items
    .filter((p) => filter === "All" || p.category === filter)
    .filter((p) => !q || `${p.name} ${p.tagline}`.toLowerCase().includes(q.toLowerCase()))
    .map<RowItem>((p) => ({
      key: p.id,
      image: resolveImage(p.image),
      title: p.name,
      subtitle: p.tagline,
      price: p.price > 0 ? formatINR(p.price) : "—",
      hidden: Boolean(p.hidden),
      builtIn: c.isBuiltIn(p.id),
      badges: (
        <>
          <Pill tone="purple">{p.category}</Pill>
          {p.availability !== "in_stock" && (
            <Pill tone="amber">{p.availability.replace("_", " ")}</Pill>
          )}
        </>
      ),
      href: `/shop/${p.id}`,
    }));
  const blank = {
    id: "",
    name: "",
    tagline: "",
    price: 0,
    image: "",
    category: "Decor",
    description: "",
    details: [],
    material: "",
    googleCategory: googleCats[10],
    availability: "in_stock" as const,
    active: true,
  };
  const p = c.draft;
  const set = (patch: Partial<Product>) => c.setDraft((x) => (x ? { ...x, ...patch } : x));

  return (
    <>
      <PageHeader
        title="Shop products"
        description="Products in the online shop. Each one gets its own page, Google Shopping listing and sitemap entry."
        actions={
          <Btn onClick={() => c.create({ ...blank })}>
            <Plus className="size-4" /> New product
          </Btn>
        }
      />
      <Toolbar q={q} setQ={setQ} filters={["All", ...cats]} filter={filter} setFilter={setFilter} />
      <CatalogTable
        rows={rows}
        empty="No products match."
        onEdit={c.edit}
        onToggle={c.toggle}
        onDelete={c.remove}
        onDuplicate={(k) =>
          c.duplicate(k, (x) => ({
            ...x,
            id: `${x.id}-copy`,
            name: `${x.name} (copy)`,
            active: false,
            hidden: true,
          }))
        }
      />
      <Editor
        open={Boolean(p)}
        onOpenChange={(o) => !o && c.setDraft(null)}
        title={p?.name ? `Edit ${p.name}` : "New product"}
        description="Fill in the description and Google category so the product can appear on Google Shopping."
        footer={
          <>
            <Btn variant="ghost" onClick={() => c.setDraft(null)}>
              Cancel
            </Btn>
            <Btn onClick={c.saveDraft} disabled={c.busy}>
              {c.busy ? "Saving…" : "Save product"}
            </Btn>
          </>
        }
      >
        {p && (
          <>
            <Section title="Basics">
              <Text
                label="Product name"
                value={p.name}
                onChange={(v) => set({ name: v, ...(c.isBuiltIn(p.id) ? {} : { id: slugify(v) }) })}
              />
              <Text
                label="Page link (slug)"
                value={p.id}
                onChange={(v) => !c.isBuiltIn(p.id) && set({ id: slugify(v) })}
                help={
                  c.isBuiltIn(p.id) ? "Built-in — the link can't change." : `/shop/${p.id || "…"}`
                }
              />
              <Text
                label="Price (₹)"
                type="number"
                value={p.price}
                onChange={(v) => set({ price: Number(v) || 0 })}
              />
              <Text
                label="Shop category"
                value={p.category}
                onChange={(v) => set({ category: v })}
                help={`Existing: ${cats.join(", ")}`}
              />
              <Select
                label="Stock"
                value={p.availability}
                onChange={(v) => set({ availability: v as Product["availability"] })}
                options={[
                  { value: "in_stock", label: "In stock" },
                  { value: "out_of_stock", label: "Out of stock" },
                  { value: "preorder", label: "Pre-order" },
                ]}
              />
              <Check
                label="Visible in the shop"
                checked={!p.hidden}
                onChange={(v) => set({ active: v, hidden: !v })}
              />
            </Section>
            <Section title="Photos" cols={1}>
              <Media
                label="Main photo"
                value={p.image}
                onChange={(v) => set({ image: v })}
                folder="products"
              />
              <Tags
                label="Extra photo links (optional)"
                value={p.gallery}
                onChange={(v) => set({ gallery: v })}
                help="Paste image URLs (uploaded photos can be copied from the main photo field)."
              />
            </Section>
            <Section title="Description" cols={1}>
              <Text
                label="Tagline (one line)"
                value={p.tagline}
                onChange={(v) => set({ tagline: v })}
              />
              <Area
                label="Full description"
                value={p.description}
                onChange={(v) => set({ description: v })}
              />
              <Tags label="Key details" value={p.details} onChange={(v) => set({ details: v })} />
              <Text label="Material" value={p.material} onChange={(v) => set({ material: v })} />
              <Select
                label="Google product category"
                value={p.googleCategory}
                onChange={(v) => set({ googleCategory: v })}
                options={Array.from(new Set([p.googleCategory, ...googleCats]))}
              />
            </Section>
          </>
        )}
      </Editor>
    </>
  );
}
