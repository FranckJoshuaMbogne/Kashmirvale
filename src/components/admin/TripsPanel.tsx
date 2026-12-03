import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { formatINR } from "@/lib/products";
import type { Recommendation } from "@/lib/recommend.functions";
import { Panel, StatusBadge } from "./ui";

type Trip = {
  id: string;
  created_at: string;
  status: string;
  user_id: string | null;
  details: {
    input?: Record<string, unknown>;
    itinerary?: Omit<Recommendation, "tripRequestId">;
    [k: string]: unknown;
  };
};

export function TripsPanel() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [emails, setEmails] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<string | null>(null);

  async function load() {
    const [{ data }, { data: profiles }] = await Promise.all([
      supabase
        .from("trip_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(300),
      supabase.from("profiles").select("id,email,full_name"),
    ]);
    setTrips((data ?? []) as unknown as Trip[]);
    setEmails(
      Object.fromEntries(
        (profiles ?? []).map((p) => [p.id, `${p.full_name ?? ""} ${p.email ?? ""}`.trim()]),
      ),
    );
  }
  useEffect(() => {
    load();
  }, []);

  async function updateTrip(id: string, status: string) {
    const { error } = await supabase.from("trip_requests").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else load();
  }

  return (
    <Panel
      title="AI trip requests"
      description="Itineraries travellers generated with the AI planner. Follow up with a quote, then move them through the stages."
    >
      {trips.length === 0 ? (
        <p className="text-sm text-muted-foreground">No trip requests yet.</p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {trips.map((t) => {
            const it = t.details?.itinerary;
            const input = (t.details?.input ?? t.details) as Record<string, unknown>;
            return (
              <li key={t.id} className="p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => setOpen(open === t.id ? null : t.id)}
                    className="flex items-center gap-2 text-left"
                  >
                    {open === t.id ? (
                      <ChevronUp className="size-4" />
                    ) : (
                      <ChevronDown className="size-4" />
                    )}
                    <span className="font-medium text-foreground">
                      {it?.headline ?? "Trip request"}
                    </span>
                    <span className="text-muted-foreground">
                      · {t.user_id ? (emails[t.user_id] ?? "user") : "guest"} ·{" "}
                      {new Date(t.created_at).toLocaleDateString("en-IN")}
                    </span>
                  </button>
                  <span className="flex items-center gap-2">
                    <StatusBadge status={t.status} />
                    <select
                      value={t.status}
                      onChange={(e) => updateTrip(t.id, e.target.value)}
                      className="rounded-lg border border-input bg-background px-2 py-1 text-xs"
                    >
                      {["requested", "in_review", "confirmed", "completed"].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </span>
                </div>
                {open === t.id && (
                  <div className="mt-3 space-y-3 rounded-xl bg-muted/50 p-4">
                    <p className="text-xs text-muted-foreground">
                      {["travelStyle", "duration", "month", "interests"]
                        .map((k) => (input?.[k] ? `${k}: ${String(input[k])}` : null))
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {it ? (
                      <>
                        <p>{it.summary}</p>
                        <ol className="space-y-1">
                          {it.itinerary.map((d) => (
                            <li key={d.day}>
                              <span className="font-semibold">
                                {d.day} — {d.title}:
                              </span>{" "}
                              {d.detail}
                            </li>
                          ))}
                        </ol>
                        {it.upsells?.length ? (
                          <p className="text-xs">
                            Suggested upgrades:{" "}
                            {it.upsells.map((u) => `${u.name} (${formatINR(u.price)})`).join(", ")}
                          </p>
                        ) : null}
                        <p className="text-xs font-semibold">Estimate: {it.estimatedTotal}</p>
                      </>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        No saved itinerary (request made before itineraries were stored).
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
