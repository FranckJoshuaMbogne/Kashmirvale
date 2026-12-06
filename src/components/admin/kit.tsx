import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type ReactNode } from "react";
import { ImagePlus, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { resolveImage } from "@/lib/catalog";
import { mergeKeepDeleted, saveConfig } from "@/lib/site-content";

/* ------------------------------------------------------------------ data */

/** Load a site_config list (including deleted markers) and save it back. */
export function useAdminList<T>(
  key: string,
  defaults: T[],
  keyFn: (x: T) => string,
  merge?: (v: unknown) => T[],
) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["site_config", key],
    queryFn: async () => {
      const { data } = await supabase
        .from("site_config")
        .select("value")
        .eq("key", key)
        .maybeSingle();
      return data?.value ?? null;
    },
  });
  const items = q.data == null ? defaults : (merge ?? mergeKeepDeleted(defaults, keyFn))(q.data);
  async function save(next: T[]) {
    await saveConfig(key, next);
    await qc.invalidateQueries({ queryKey: ["site_config", key] });
  }
  return { items, save, loading: q.isLoading };
}

/* ---------------------------------------------------------------- upload */

/** Upload to the public "media" bucket; returns the public URL. */
export async function uploadMedia(file: File, folder: string) {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
  const path = `${folder}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from("media")
    .upload(path, file, { cacheControl: "31536000", upsert: false });
  if (error) {
    const hint = /bucket/i.test(error.message)
      ? "The media bucket isn't set up yet — ask Lovable to apply the pending database migration, or paste a link instead."
      : error.message;
    throw new Error(hint);
  }
  return supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
}

/* ---------------------------------------------------------------- fields */

const input =
  "w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";

export function Field({
  label,
  help,
  children,
  className = "",
}: {
  label: string;
  help?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium text-foreground">{label}</span>
      {children}
      {help && <span className="mt-1 block text-xs text-muted-foreground">{help}</span>}
    </label>
  );
}

export function Text({
  label,
  value,
  onChange,
  help,
  type = "text",
  placeholder,
  className,
}: {
  label: string;
  value: string | number | undefined;
  onChange: (v: string) => void;
  help?: string;
  type?: string;
  placeholder?: string;
  className?: string;
}) {
  return (
    <Field label={label} help={help} className={className}>
      <input
        type={type}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={input}
      />
    </Field>
  );
}

export function Area({
  label,
  value,
  onChange,
  help,
  rows = 4,
  className,
}: {
  label: string;
  value: string | undefined;
  onChange: (v: string) => void;
  help?: string;
  rows?: number;
  className?: string;
}) {
  return (
    <Field label={label} help={help} className={className}>
      <textarea
        rows={rows}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className={input}
      />
    </Field>
  );
}

export function Select({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[] | { value: string; label: string }[];
  className?: string;
}) {
  return (
    <Field label={label} className={className}>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`${input} h-10`}>
        {options.map((o) => {
          const opt = typeof o === "string" ? { value: o, label: o } : o;
          return (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          );
        })}
      </select>
    </Field>
  );
}

/** Chips editor for string lists (Enter or comma adds). */
export function Tags({
  label,
  value,
  onChange,
  help,
  suggestions,
  className,
}: {
  label: string;
  value: string[] | undefined;
  onChange: (v: string[]) => void;
  help?: string;
  suggestions?: string[];
  className?: string;
}) {
  const [draft, setDraft] = useState("");
  const list = value ?? [];
  const add = (t: string) => {
    const v = t.trim();
    if (v && !list.includes(v)) onChange([...list, v]);
    setDraft("");
  };
  return (
    <Field label={label} help={help} className={className}>
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-input bg-background p-2">
        {list.map((t) => (
          <span
            key={t}
            className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium"
          >
            {t}
            <button
              type="button"
              aria-label={`Remove ${t}`}
              onClick={() => onChange(list.filter((x) => x !== t))}
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(draft);
            }
            if (e.key === "Backspace" && !draft && list.length) onChange(list.slice(0, -1));
          }}
          onBlur={() => draft && add(draft)}
          placeholder="Type and press Enter"
          className="min-w-32 flex-1 bg-transparent px-1 text-sm outline-none"
        />
      </div>
      {suggestions && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {suggestions
            .filter((s) => !list.includes(s))
            .map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => add(s)}
                className="rounded-full border border-dashed border-border px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted"
              >
                + {s}
              </button>
            ))}
        </div>
      )}
    </Field>
  );
}

/** URL field with upload button and preview, for images or videos. */
export function Media({
  label,
  value,
  onChange,
  kind = "image",
  folder = "uploads",
  help,
  className,
}: {
  label: string;
  value: string | undefined;
  onChange: (v: string) => void;
  kind?: "image" | "video";
  folder?: string;
  help?: string;
  className?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function onFile(f: File | undefined) {
    if (!f) return;
    const max = kind === "video" ? 100 : 10;
    if (f.size > max * 1024 * 1024) return toast.error(`File is larger than ${max} MB.`);
    setBusy(true);
    try {
      onChange(await uploadMedia(f, folder));
      toast.success("Uploaded");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  }
  const src = kind === "image" ? resolveImage(value) : value;
  return (
    <Field
      label={label}
      help={
        help ??
        (kind === "image"
          ? "Upload, paste an https:// link, or use asset:dal-lake style built-in photos."
          : "Upload an MP4/WebM (max 100 MB) or paste a file or YouTube link.")
      }
      className={className}
    >
      <div className="flex gap-3">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
          {value ? (
            kind === "video" && !/youtu/.test(value) ? (
              <video src={value} muted className="size-full object-cover" />
            ) : kind === "video" ? (
              <span className="px-1 text-center text-[0.6rem] text-muted-foreground">
                YouTube video
              </span>
            ) : (
              <img src={src} alt="" className="size-full object-cover" />
            )
          ) : (
            <ImagePlus className="size-6 text-muted-foreground" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <input
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://…"
            className={input}
          />
          <div className="flex gap-2">
            <input
              ref={ref}
              type="file"
              accept={kind === "image" ? "image/*" : "video/mp4,video/webm"}
              hidden
              onChange={(e) => onFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => ref.current?.click()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Upload className="size-3.5" />
              )}{" "}
              Upload
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange("")}
                className="rounded-lg px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
    </Field>
  );
}

/** Repeater for {title, desc} rows (itineraries). */
export function Rows({
  label,
  value,
  onChange,
  titleLabel = "Title",
  descLabel = "Description",
  addLabel = "Add row",
}: {
  label: string;
  value: { title: string; desc: string }[] | undefined;
  onChange: (v: { title: string; desc: string }[]) => void;
  titleLabel?: string;
  descLabel?: string;
  addLabel?: string;
}) {
  const rows = value ?? [];
  const set = (i: number, patch: Partial<{ title: string; desc: string }>) =>
    onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <ol className="space-y-2">
        {rows.map((r, i) => (
          <li
            key={i}
            className="grid grid-cols-[2rem_1fr_auto] items-start gap-2 rounded-xl border border-border p-2"
          >
            <span className="mt-2 flex size-7 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
              {i + 1}
            </span>
            <div className="grid gap-2">
              <input
                value={r.title}
                onChange={(e) => set(i, { title: e.target.value })}
                placeholder={titleLabel}
                className={input}
              />
              <textarea
                rows={2}
                value={r.desc}
                onChange={(e) => set(i, { desc: e.target.value })}
                placeholder={descLabel}
                className={input}
              />
            </div>
            <div className="flex flex-col gap-1">
              <button
                type="button"
                aria-label="Move up"
                disabled={i === 0}
                onClick={() => {
                  const n = [...rows];
                  [n[i - 1], n[i]] = [n[i], n[i - 1]];
                  onChange(n);
                }}
                className="rounded px-2 text-xs hover:bg-muted disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                aria-label="Move down"
                disabled={i === rows.length - 1}
                onClick={() => {
                  const n = [...rows];
                  [n[i + 1], n[i]] = [n[i], n[i + 1]];
                  onChange(n);
                }}
                className="rounded px-2 text-xs hover:bg-muted disabled:opacity-30"
              >
                ↓
              </button>
              <button
                type="button"
                aria-label="Remove"
                onClick={() => onChange(rows.filter((_, j) => j !== i))}
                className="rounded px-2 text-destructive hover:bg-muted"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={() => onChange([...rows, { title: "", desc: "" }])}
        className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-1.5 text-sm hover:bg-muted"
      >
        <Plus className="size-4" /> {addLabel}
      </button>
    </div>
  );
}

export function Check({
  label,
  help,
  checked,
  onChange,
}: {
  label: string;
  help?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 size-4 accent-[var(--brand)]"
      />
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {help && <span className="block text-xs text-muted-foreground">{help}</span>}
      </span>
    </label>
  );
}

/* ---------------------------------------------------------------- layout */

export function Editor({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-2xl">
        <SheetHeader className="border-b border-border px-6 py-4 text-left">
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">{children}</div>
        <div className="flex items-center justify-end gap-2 border-t border-border bg-card px-6 py-3">
          {footer}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function Section({
  title,
  children,
  cols = 2,
}: {
  title: string;
  children: ReactNode;
  cols?: 1 | 2;
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
        {title}
      </legend>
      <div className={`grid gap-3 ${cols === 2 ? "sm:grid-cols-2" : ""}`}>{children}</div>
    </fieldset>
  );
}

export function Btn({
  children,
  onClick,
  variant = "primary",
  disabled,
  type = "button",
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "danger" | "outline";
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
}) {
  const styles = {
    primary: "bg-primary text-primary-foreground hover:opacity-90",
    outline: "border border-border hover:bg-muted",
    ghost: "hover:bg-muted",
    danger: "text-destructive hover:bg-destructive/10",
  }[variant];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold">{title}</h1>
        {description && (
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Pill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "green" | "amber" | "red" | "purple";
}) {
  const t = {
    neutral: "bg-secondary text-secondary-foreground",
    green: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
    amber: "bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300",
    red: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
    purple: "bg-brand-soft text-link",
  }[tone];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${t}`}
    >
      {children}
    </span>
  );
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
