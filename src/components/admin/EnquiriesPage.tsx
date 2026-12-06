import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Mail, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Pill } from "./kit";

type Enquiry = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  destination: string | null;
  travel_month: string | null;
  message: string | null;
  status: string;
  created_at: string;
};

const statuses = [
  { id: "new", label: "New", tone: "purple" as const },
  { id: "in_progress", label: "In progress", tone: "amber" as const },
  { id: "responded", label: "Quoted", tone: "neutral" as const },
  { id: "closed", label: "Closed", tone: "green" as const },
];

const sourceOf = (m: string | null) => m?.match(/^\[([^\]]+)\]/)?.[1] ?? "Quote form";
const cleanMessage = (m: string | null) => m?.replace(/^\[[^\]]+\]\s*/, "") ?? "";

export const TICKET_TAG = "AI chat ticket";

/** `tickets` shows only conversations the AI assistant handed over to the team. */
export function EnquiriesPage({ tickets = false }: { tickets?: boolean }) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");
  const q = useQuery({
    queryKey: ["admin", "enquiries"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enquiries" as never)
        .select("id,name,phone,email,destination,travel_month,message,status,created_at")
        .order("created_at" as never, { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as unknown as Enquiry[];
    },
  });
  const scoped = (q.data ?? []).filter((e) => (sourceOf(e.message) === TICKET_TAG) === tickets);
  const list = scoped.filter((e) => filter === "all" || e.status === filter);
  const count = (s: string) => scoped.filter((e) => e.status === s).length;

  async function setStatus(id: string, status: string) {
    const { error } = await supabase
      .from("enquiries" as never)
      .update({ status } as never)
      .eq("id" as never, id as never);
    if (error) return toast.error("Could not update the status.");
    qc.setQueryData<Enquiry[]>(["admin", "enquiries"], (l) =>
      l?.map((e) => (e.id === id ? { ...e, status } : e)),
    );
  }
  async function remove(id: string) {
    if (!window.confirm("Delete this enquiry?")) return;
    const { error } = await supabase
      .from("enquiries" as never)
      .delete()
      .eq("id" as never, id as never);
    if (error) return toast.error("Could not delete (your role may not allow it).");
    qc.setQueryData<Enquiry[]>(["admin", "enquiries"], (l) => l?.filter((e) => e.id !== id));
  }

  return (
    <>
      <PageHeader
        title={tickets ? "Chat tickets" : "Enquiries & leads"}
        description={
          tickets
            ? "Conversations the AI assistant handed to the team — the traveller is waiting for a person. The full chat is included."
            : "Quote requests from the website form and both popups. Move each one along as you reply."
        }
      />
      <div className="mb-4 flex flex-wrap gap-1.5">
        <button
          data-active={filter === "all"}
          onClick={() => setFilter("all")}
          className="chip text-xs"
        >
          All ({scoped.length})
        </button>
        {statuses.map((s) => (
          <button
            key={s.id}
            data-active={filter === s.id}
            onClick={() => setFilter(s.id)}
            className="chip text-xs"
          >
            {s.label} ({count(s.id)})
          </button>
        ))}
      </div>
      {q.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : !list.length ? (
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          Nothing here.
        </p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((e) => {
            const wa = `https://wa.me/${e.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${e.name}, this is KashmirVale about your ${e.destination ?? "trip"} enquiry.`)}`;
            return (
              <article key={e.id} className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{e.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(e.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  </div>
                  <Pill tone="purple">{sourceOf(e.message)}</Pill>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">Destination</dt>
                    <dd className="font-medium">{e.destination || "Not sure yet"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Month</dt>
                    <dd className="font-medium">{e.travel_month || "—"}</dd>
                  </div>
                </dl>
                {cleanMessage(e.message) && (
                  <p
                    className={`mt-3 whitespace-pre-line rounded-xl bg-muted p-3 text-sm ${tickets ? "max-h-56 overflow-y-auto" : ""}`}
                  >
                    {cleanMessage(e.message)}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <a
                    href={wa}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-whatsapp px-3 py-1.5 text-xs"
                  >
                    WhatsApp
                  </a>
                  <a
                    href={`tel:${e.phone}`}
                    className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
                  >
                    <Phone className="size-3.5" /> {e.phone}
                  </a>
                  {e.email && (
                    <a
                      href={`mailto:${e.email}`}
                      className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
                    >
                      <Mail className="size-3.5" /> Email
                    </a>
                  )}
                  <select
                    value={e.status}
                    onChange={(ev) => setStatus(e.id, ev.target.value)}
                    className="ml-auto h-8 rounded-full border border-input bg-background px-3 text-xs font-semibold"
                  >
                    {statuses.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                    {!statuses.some((s) => s.id === e.status) && (
                      <option value={e.status}>{e.status}</option>
                    )}
                  </select>
                  <button
                    onClick={() => remove(e.id)}
                    aria-label="Delete"
                    className="rounded-lg p-1.5 text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
