import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { formatINR } from "@/lib/products";
import { Panel, StatusBadge } from "./ui";

export type OrderRow = {
  id: string;
  created_at: string;
  status: string;
  total: number;
  subtotal: number | null;
  discount: number | null;
  discount_code: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  shipping_address: string | null;
  notes: string | null;
  payment_provider: string | null;
  provider_order_id: string | null;
  provider_payment_id: string | null;
  charged_amount: number | null;
  charged_currency: string | null;
  paid_at: string | null;
  items: { id: string; name: string; price: number; qty: number }[];
};

const statuses = [
  "all",
  "pending",
  "paid",
  "confirmed",
  "fulfilled",
  "cancelled",
  "failed",
  "refunded",
];
// "paid" is set automatically by Razorpay/PayPal; admins can also mark offline payments (bank transfer, cash) as paid.
const adminStatuses = ["paid", "confirmed", "fulfilled", "cancelled", "refunded"];

export function OrdersPanel() {
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    setLoading(false);
    if (error) toast.error(error.message);
    setRows((data ?? []) as unknown as OrderRow[]);
  }
  useEffect(() => {
    load();
  }, []);

  async function setStatus(id: string, status: string) {
    const { error } = await supabase
      .from("orders")
      .update({ status } as never)
      .eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success(`Order marked ${status}`);
      load();
    }
  }

  const visible = useMemo(
    () => (filter === "all" ? rows : rows.filter((r) => r.status === filter)),
    [rows, filter],
  );

  return (
    <Panel
      title="Orders"
      description="Every checkout. Orders become “paid” automatically when Razorpay or PayPal confirms the payment; you then confirm and fulfil them."
      actions={
        <div className="flex items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-lg border border-input bg-background px-2 py-1.5 text-sm"
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            onClick={load}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm"
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      }
    >
      {visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">No orders.</p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {visible.map((o) => (
            <li key={o.id} className="p-3">
              <button
                onClick={() => setOpen(open === o.id ? null : o.id)}
                className="flex w-full flex-wrap items-center justify-between gap-2 text-left text-sm"
              >
                <span className="flex items-center gap-3">
                  <span className="font-mono text-xs text-muted-foreground">
                    #{o.id.slice(0, 8)}
                  </span>
                  <span className="font-medium text-foreground">
                    {o.contact_name ?? o.contact_email ?? "—"}
                  </span>
                  <span className="text-muted-foreground">
                    {new Date(o.created_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="text-xs uppercase text-muted-foreground">
                    {o.payment_provider ?? "—"}
                  </span>
                  <span className="font-semibold">{formatINR(o.total)}</span>
                  <StatusBadge status={o.status} />
                  {open === o.id ? (
                    <ChevronUp className="size-4" />
                  ) : (
                    <ChevronDown className="size-4" />
                  )}
                </span>
              </button>
              {open === o.id && (
                <div className="mt-3 grid gap-4 rounded-xl bg-muted/50 p-4 text-sm md:grid-cols-2">
                  <div>
                    <p className="mb-1 font-semibold">Items</p>
                    <ul className="space-y-1">
                      {(o.items ?? []).map((it) => (
                        <li key={it.id} className="flex justify-between gap-2">
                          <span>
                            {it.qty} × {it.name}
                          </span>
                          <span>{formatINR(it.price * it.qty)}</span>
                        </li>
                      ))}
                    </ul>
                    {o.discount ? (
                      <p className="mt-2 text-muted-foreground">
                        Discount {o.discount_code}: −{formatINR(o.discount)}
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-1">
                    <p>
                      <span className="font-semibold">Email:</span> {o.contact_email ?? "—"}
                    </p>
                    <p>
                      <span className="font-semibold">Phone:</span> {o.contact_phone ?? "—"}
                    </p>
                    <p>
                      <span className="font-semibold">Address:</span> {o.shipping_address ?? "—"}
                    </p>
                    {o.notes && (
                      <p>
                        <span className="font-semibold">Notes:</span> {o.notes}
                      </p>
                    )}
                    <p className="pt-2 text-xs text-muted-foreground">
                      Provider order: {o.provider_order_id ?? "—"} · Payment:{" "}
                      {o.provider_payment_id ?? "—"}
                      {o.charged_amount
                        ? ` · Charged ${o.charged_amount} ${o.charged_currency}`
                        : ""}
                      {o.paid_at ? ` · Paid ${new Date(o.paid_at).toLocaleString("en-IN")}` : ""}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <span className="text-xs font-semibold">Change status:</span>
                      {adminStatuses
                        .filter((s) => s !== o.status)
                        .map((s) => (
                          <button
                            key={s}
                            onClick={() => setStatus(o.id, s)}
                            className="rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold"
                          >
                            {s}
                          </button>
                        ))}
                    </div>
                    {o.status === "refunded" && (
                      <p className="text-xs text-muted-foreground">
                        Remember to issue the refund in the Razorpay or PayPal dashboard.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
