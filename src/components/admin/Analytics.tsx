import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Inbox,
  MessageSquare,
  ShoppingBag,
  Star,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { adminListReviews } from "@/lib/admin-content.functions";
import { formatINR } from "@/lib/products";
import { PageHeader, Pill } from "./kit";

const PAID = ["paid", "confirmed", "fulfilled"];
const COLORS = [
  "var(--brand)",
  "var(--saffron)",
  "var(--whatsapp)",
  "oklch(0.62 0.15 250)",
  "oklch(0.7 0.12 330)",
  "oklch(0.6 0.03 285)",
];
const DAY = 86_400_000;

type Order = {
  id: string;
  status: string;
  total: number;
  created_at: string;
  contact_email: string | null;
  contact_name?: string | null;
  user_id: string | null;
};
type Enquiry = {
  id: string;
  created_at: string;
  name: string;
  destination: string | null;
  message: string | null;
  status: string;
  phone: string;
};
type PageView = {
  created_at: string;
  path: string;
  referrer: string | null;
  session_id: string;
  device: string | null;
};

function sourceOf(e: Enquiry) {
  const m = e.message?.match(/^\[([^\]]+)\]/);
  return m ? m[1] : "Quote form";
}

async function fetchAll(days: number) {
  const since = new Date(Date.now() - 2 * days * DAY).toISOString(); // current + previous period
  const [orders, enquiries, trips, profiles, items, views, chats] = await Promise.all([
    supabase
      .from("orders")
      .select("*")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(2000),
    supabase
      .from("enquiries" as never)
      .select("id,created_at,name,destination,message,status,phone")
      .gte("created_at" as never, since)
      .order("created_at" as never, { ascending: false })
      .limit(2000),
    supabase
      .from("trip_requests")
      .select("id,created_at,details")
      .gte("created_at", since)
      .limit(2000),
    supabase.from("profiles").select("id,created_at").gte("created_at", since).limit(5000),
    supabase
      .from("order_items")
      .select("name,product_type,line_total,quantity,created_at")
      .gte("created_at", since)
      .limit(5000),
    supabase
      .from("page_views" as never)
      .select("created_at,path,referrer,session_id,device")
      .gte("created_at" as never, since)
      .limit(20000),
    supabase
      .from("chat_threads")
      .select("id,status,last_message_at")
      .eq("status", "open")
      .limit(200),
  ]);
  return {
    orders: (orders.data ?? []) as unknown as Order[],
    enquiries: (enquiries.data ?? []) as unknown as Enquiry[],
    trips: (trips.data ?? []) as { id: string; created_at: string }[],
    profiles: (profiles.data ?? []) as { id: string; created_at: string }[],
    items: (items.data ?? []) as {
      name: string;
      product_type: string;
      line_total: number;
      quantity: number;
      created_at: string;
    }[],
    views: (views.data ?? []) as unknown as PageView[],
    viewsReady: !views.error,
    openChats: (chats.data ?? []).length,
  };
}

function useAnalytics(days: number) {
  return useQuery({
    queryKey: ["admin", "analytics", days],
    queryFn: () => fetchAll(days),
    staleTime: 60_000,
  });
}

function split<T extends { created_at: string }>(rows: T[], days: number) {
  const now = Date.now();
  const cur = rows.filter((r) => now - +new Date(r.created_at) <= days * DAY);
  const prev = rows.filter((r) => {
    const age = now - +new Date(r.created_at);
    return age > days * DAY && age <= 2 * days * DAY;
  });
  return { cur, prev };
}

function byDay<T extends { created_at: string }>(
  rows: T[],
  days: number,
  value: (r: T) => number = () => 1,
) {
  const out: { day: string; label: string; value: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * DAY);
    const key = d.toISOString().slice(0, 10);
    out.push({
      day: key,
      label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      value: 0,
    });
  }
  const idx = new Map(out.map((o, i) => [o.day, i]));
  for (const r of rows) {
    const i = idx.get(r.created_at.slice(0, 10));
    if (i !== undefined) out[i].value += value(r);
  }
  return out;
}

function countBy<T>(rows: T[], key: (r: T) => string | null | undefined, top = 8) {
  const m = new Map<string, number>();
  for (const r of rows) {
    const k = key(r);
    if (k) m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, top);
}

/* ----------------------------------------------------------------- pieces */

function RangePicker({ days, setDays }: { days: number; setDays: (d: number) => void }) {
  return (
    <div className="inline-flex rounded-full border border-border bg-card p-1">
      {[7, 30, 90].map((d) => (
        <button
          key={d}
          onClick={() => setDays(d)}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${days === d ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          {d} days
        </button>
      ))}
    </div>
  );
}

function Delta({ cur, prev }: { cur: number; prev: number }) {
  if (!prev && !cur) return <span className="text-muted-foreground">No data yet</span>;
  if (!prev) return <span className="text-emerald-600">New this period</span>;
  const pct = ((cur - prev) / prev) * 100;
  const up = pct >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 font-semibold ${up ? "text-emerald-600" : "text-rose-600"}`}
    >
      {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
      {Math.abs(pct).toFixed(0)}%{" "}
      <span className="font-normal text-muted-foreground">vs previous</span>
    </span>
  );
}

function KpiCard({
  label,
  value,
  cur,
  prev,
}: {
  label: string;
  value: ReactNode;
  cur: number;
  prev: number;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1.5 font-display text-3xl font-bold">{value}</p>
      <p className="mt-1 text-xs">
        <Delta cur={cur} prev={prev} />
      </p>
    </div>
  );
}

function ChartCard({
  title,
  children,
  action,
  className = "",
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-border bg-card p-5 ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const tooltipStyle = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    fontSize: 12,
    color: "var(--popover-foreground)",
  },
};

function TrendChart({
  data,
  money,
  color = "var(--brand)",
}: {
  data: { label: string; value: number }[];
  money?: boolean;
  color?: string;
}) {
  const id = `g${color.replace(/[^a-z0-9]/gi, "")}`;
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ left: 0, right: 8, top: 5 }}>
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          fontSize={11}
          minTickGap={24}
          stroke="var(--muted-foreground)"
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          fontSize={11}
          width={money ? 56 : 32}
          allowDecimals={false}
          stroke="var(--muted-foreground)"
          tickFormatter={(v) =>
            money ? `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}` : String(v)
          }
        />
        <Tooltip {...tooltipStyle} formatter={(v: number) => (money ? formatINR(v) : v)} />
        <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2} fill={`url(#${id})`} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function HBars({ data, empty }: { data: { name: string; value: number }[]; empty: string }) {
  if (!data.length)
    return <p className="py-10 text-center text-sm text-muted-foreground">{empty}</p>;
  const max = Math.max(...data.map((d) => d.value));
  return (
    <ul className="space-y-2.5">
      {data.map((d) => (
        <li key={d.name} className="text-sm">
          <div className="flex justify-between gap-2">
            <span className="truncate">{d.name}</span>
            <span className="font-semibold">{d.value}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-muted">
            <div
              className="h-2 rounded-full bg-brand"
              style={{ width: `${(d.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Donut({ data, empty }: { data: { name: string; value: number }[]; empty: string }) {
  if (!data.length)
    return <p className="py-10 text-center text-sm text-muted-foreground">{empty}</p>;
  const total = data.reduce((n, d) => n + d.value, 0);
  return (
    <div className="flex items-center gap-4">
      <ResponsiveContainer width={150} height={150}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={45}
            outerRadius={70}
            paddingAngle={2}
            stroke="none"
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip {...tooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
      <ul className="flex-1 space-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2">
            <span
              className="size-2.5 rounded-full"
              style={{ background: COLORS[i % COLORS.length] }}
            />
            <span className="flex-1 truncate">{d.name}</span>
            <span className="font-semibold">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TrafficSetup() {
  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/50 p-5 text-sm">
      <p className="font-semibold">Visitor tracking isn't switched on yet.</p>
      <p className="mt-1 text-muted-foreground">
        Open the project in Lovable and ask it to “apply the pending Supabase migration{" "}
        <code>admin_media_and_analytics</code>”. Visits start counting right after — no cookies, no
        personal data.
      </p>
    </div>
  );
}

/* --------------------------------------------------------------- overview */

export function DashboardOverview({ userName }: { userName?: string }) {
  const [days, setDays] = useState(30);
  const q = useAnalytics(days);
  const listReviews = useServerFn(adminListReviews);
  const reviews = useQuery({ queryKey: ["admin", "reviews"], queryFn: () => listReviews() });
  const d = q.data;
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const o = d
    ? split(
        d.orders.filter((x) => PAID.includes(x.status)),
        days,
      )
    : { cur: [], prev: [] };
  const e = d ? split(d.enquiries, days) : { cur: [], prev: [] };
  const t = d ? split(d.trips, days) : { cur: [], prev: [] };
  const p = d ? split(d.profiles, days) : { cur: [], prev: [] };
  const v = d ? split(d.views, days) : { cur: [], prev: [] };
  const sessions = (rows: PageView[]) => new Set(rows.map((r) => r.session_id)).size;
  const revenue = (rows: Order[]) => rows.reduce((n, r) => n + r.total, 0);
  const pendingReviews = (reviews.data ?? []).filter((r) => !r.approved).length;
  const newLeads = (d?.enquiries ?? []).filter((x) => x.status === "new").length;
  const unpaid = (d?.orders ?? []).filter(
    (x) => x.status === "pending" && Date.now() - +new Date(x.created_at) < 7 * DAY,
  ).length;

  return (
    <>
      <PageHeader
        title={`${greet}${userName ? `, ${userName}` : ""}`}
        description="Here's how KashmirVale is doing."
        actions={<RangePicker days={days} setDays={setDays} />}
      />
      {q.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <div className="grid gap-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
            <KpiCard
              label="Revenue"
              value={formatINR(revenue(o.cur))}
              cur={revenue(o.cur)}
              prev={revenue(o.prev)}
            />
            <KpiCard
              label="Paid orders"
              value={o.cur.length}
              cur={o.cur.length}
              prev={o.prev.length}
            />
            <KpiCard
              label="Leads & enquiries"
              value={e.cur.length}
              cur={e.cur.length}
              prev={e.prev.length}
            />
            <KpiCard
              label="AI itineraries"
              value={t.cur.length}
              cur={t.cur.length}
              prev={t.prev.length}
            />
            {d?.viewsReady ? (
              <KpiCard
                label="Visitors"
                value={sessions(v.cur)}
                cur={sessions(v.cur)}
                prev={sessions(v.prev)}
              />
            ) : (
              <KpiCard
                label="New sign-ups"
                value={p.cur.length}
                cur={p.cur.length}
                prev={p.prev.length}
              />
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <Attention to="enquiries" icon={Inbox} label="New enquiries" value={newLeads} />
            <Attention to="reviews" icon={Star} label="Reviews to approve" value={pendingReviews} />
            <Attention
              to="orders"
              icon={ShoppingBag}
              label="Unpaid checkouts (7 days)"
              value={unpaid}
            />
            <Attention
              to="messages"
              icon={MessageSquare}
              label="Open conversations"
              value={d?.openChats ?? 0}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <ChartCard
              title="Revenue"
              className="xl:col-span-2"
              action={
                <span className="text-xs text-muted-foreground">Paid orders, last {days} days</span>
              }
            >
              <TrendChart data={byDay(o.cur, days, (r) => r.total)} money />
            </ChartCard>
            <ChartCard title="Where leads come from">
              <Donut data={countBy(e.cur, sourceOf)} empty="No leads yet in this period." />
            </ChartCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <ChartCard title="Leads per day" className="xl:col-span-2">
              <TrendChart data={byDay(e.cur, days)} color="var(--saffron)" />
            </ChartCard>
            <ChartCard title="Most requested places">
              <HBars
                data={countBy(e.cur, (x) => x.destination, 6)}
                empty="No destinations requested yet."
              />
            </ChartCard>
          </div>

          <ChartCard
            title="Latest leads"
            action={
              <Link
                to="/admin"
                search={{ tab: "enquiries" }}
                className="text-sm font-semibold text-link"
              >
                All enquiries →
              </Link>
            }
          >
            {(d?.enquiries ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No enquiries yet.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {(d?.enquiries ?? []).slice(0, 8).map((x) => (
                  <li
                    key={x.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <span>
                      <span className="font-semibold">{x.name}</span>{" "}
                      <span className="text-muted-foreground">
                        · {x.destination ?? "Any destination"} ·{" "}
                        {new Date(x.created_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Pill tone="purple">{sourceOf(x)}</Pill>
                      <a
                        href={`https://wa.me/${x.phone.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-link"
                      >
                        WhatsApp
                      </a>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </ChartCard>
        </div>
      )}
    </>
  );
}

function Attention({
  to,
  icon: Icon,
  label,
  value,
}: {
  to: "enquiries" | "reviews" | "orders" | "messages";
  icon: typeof Inbox;
  label: string;
  value: number;
}) {
  return (
    <Link
      to="/admin"
      search={{ tab: to }}
      className={`group flex items-center gap-3 rounded-2xl border p-4 transition-colors hover:bg-muted ${value ? "border-brand/40 bg-brand-soft/60" : "border-border bg-card"}`}
    >
      <span
        className={`flex size-10 items-center justify-center rounded-full ${value ? "bg-brand text-white" : "bg-muted text-muted-foreground"}`}
      >
        <Icon className="size-4" />
      </span>
      <span className="flex-1">
        <span className="block font-display text-xl font-bold">{value}</span>
        <span className="block text-xs text-muted-foreground">{label}</span>
      </span>
      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

/* -------------------------------------------------------------- analytics */

export function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const q = useAnalytics(days);
  const d = q.data;
  const views = d ? split(d.views, days).cur : [];
  const enquiries = d ? split(d.enquiries, days).cur : [];
  const paid = d
    ? split(
        d.orders.filter((x) => PAID.includes(x.status)),
        days,
      ).cur
    : [];
  const items = d ? split(d.items, days).cur : [];
  const sessions = new Set(views.map((v) => v.session_id)).size;
  const conv = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : "—");

  const sales = new Map<string, number>();
  for (const i of items) sales.set(i.product_type, (sales.get(i.product_type) ?? 0) + i.line_total);
  const topItems = new Map<string, number>();
  for (const i of items) topItems.set(i.name, (topItems.get(i.name) ?? 0) + i.quantity);

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Traffic, conversion and sales. Visits are counted anonymously, without cookies."
        actions={<RangePicker days={days} setDays={setDays} />}
      />
      {q.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <div className="grid gap-6">
          {!d?.viewsReady && <TrafficSetup />}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Stat label="Visitors" value={sessions} />
            <Stat label="Page views" value={views.length} />
            <Stat
              label="Leads"
              value={enquiries.length}
              hint={`${conv(enquiries.length, sessions)} of visitors`}
            />
            <Stat
              label="Paid orders"
              value={paid.length}
              hint={`${conv(paid.length, sessions)} of visitors`}
            />
            <Stat
              label="Revenue"
              value={formatINR(paid.reduce((n, x) => n + x.total, 0))}
              hint={
                paid.length
                  ? `Avg ${formatINR(Math.round(paid.reduce((n, x) => n + x.total, 0) / paid.length))} / order`
                  : undefined
              }
            />
          </div>

          <ChartCard title="Visitors per day">
            {d?.viewsReady ? (
              <TrendChart
                data={byDay(
                  Object.values(
                    Object.fromEntries(
                      views.map((v) => [v.session_id + v.created_at.slice(0, 10), v]),
                    ),
                  ),
                  days,
                )}
              />
            ) : (
              <TrafficSetup />
            )}
          </ChartCard>

          <div className="grid gap-6 lg:grid-cols-3">
            <ChartCard title="Top pages">
              <HBars data={countBy(views, (v) => v.path, 8)} empty="No visits recorded yet." />
            </ChartCard>
            <ChartCard title="Where visitors come from">
              <HBars
                data={countBy(views, (v) => v.referrer ?? "Direct / unknown", 8)}
                empty="No visits recorded yet."
              />
            </ChartCard>
            <ChartCard title="Devices">
              <Donut
                data={countBy(views, (v) => v.device ?? "unknown")}
                empty="No visits recorded yet."
              />
            </ChartCard>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <ChartCard title="Funnel">
              <Funnel
                steps={[
                  { label: "Visitors", value: sessions },
                  { label: "Leads", value: enquiries.length },
                  { label: "Paid orders", value: paid.length },
                ]}
              />
            </ChartCard>
            <ChartCard title="Sales by type">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={[...sales.entries()].map(([name, value]) => ({ name, value }))}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="name"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    stroke="var(--muted-foreground)"
                  />
                  <YAxis
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    width={56}
                    stroke="var(--muted-foreground)"
                    tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                  />
                  <Tooltip {...tooltipStyle} formatter={(v: number) => formatINR(v)} />
                  <Bar dataKey="value" fill="var(--brand)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard title="Best sellers">
              <HBars
                data={[...topItems.entries()]
                  .map(([name, value]) => ({ name, value }))
                  .sort((a, b) => b.value - a.value)
                  .slice(0, 6)}
                empty="No sales in this period."
              />
            </ChartCard>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard title="Leads by source">
              <Donut data={countBy(enquiries, sourceOf)} empty="No leads yet." />
            </ChartCard>
            <ChartCard title="Most requested places">
              <HBars
                data={countBy(enquiries, (x) => x.destination, 8)}
                empty="No destinations requested yet."
              />
            </ChartCard>
          </div>
        </div>
      )}
    </>
  );
}

function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1.5 font-display text-2xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const max = Math.max(1, ...steps.map((s) => s.value));
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={s.label}>
          <div className="flex justify-between text-sm">
            <span>{s.label}</span>
            <span className="font-semibold">{s.value}</span>
          </div>
          <div className="mt-1 h-7 rounded-lg bg-muted">
            <div
              className="flex h-7 items-center rounded-lg px-2 text-xs font-semibold text-white"
              style={{ width: `${Math.max(6, (s.value / max) * 100)}%`, background: COLORS[i] }}
            >
              {i > 0 && steps[i - 1].value
                ? `${((s.value / steps[i - 1].value) * 100).toFixed(0)}%`
                : ""}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

/* --------------------------------------------------------------- customers */

export function CustomersPage() {
  const q = useQuery({
    queryKey: ["admin", "customers"],
    queryFn: async () => {
      const [profiles, orders, enquiries] = await Promise.all([
        supabase
          .from("profiles")
          .select("id,full_name,email,phone,created_at")
          .order("created_at", { ascending: false })
          .limit(1000),
        supabase.from("orders").select("user_id,contact_email,total,status,created_at").limit(5000),
        supabase
          .from("enquiries" as never)
          .select("name,phone,email,destination,created_at,message")
          .order("created_at" as never, { ascending: false })
          .limit(1000),
      ]);
      return {
        profiles: (profiles.data ?? []) as {
          id: string;
          full_name: string | null;
          email: string | null;
          phone: string | null;
          created_at: string;
        }[],
        orders: (orders.data ?? []) as {
          user_id: string | null;
          contact_email: string | null;
          total: number;
          status: string;
          created_at: string;
        }[],
        enquiries: (enquiries.data ?? []) as unknown as (Enquiry & { email: string | null })[],
      };
    },
  });
  const [tab, setTab] = useState<"accounts" | "leads">("accounts");
  const [search, setSearch] = useState("");
  const d = q.data;
  const match = (s: string) => !search || s.toLowerCase().includes(search.toLowerCase());

  const accounts = (d?.profiles ?? [])
    .map((p) => {
      const mine = (d?.orders ?? []).filter((o) => o.user_id === p.id && PAID.includes(o.status));
      return {
        ...p,
        orders: mine.length,
        spent: mine.reduce((n, o) => n + o.total, 0),
        last: mine[0]?.created_at,
      };
    })
    .filter((p) => match(`${p.full_name ?? ""} ${p.email ?? ""} ${p.phone ?? ""}`));

  const leads = (d?.enquiries ?? []).filter((x) =>
    match(`${x.name} ${x.phone} ${x.email ?? ""} ${x.destination ?? ""}`),
  );

  function exportCsv() {
    const rows =
      tab === "accounts"
        ? [
            ["Name", "Email", "Phone", "Joined", "Paid orders", "Total spent"],
            ...accounts.map((a) => [
              a.full_name ?? "",
              a.email ?? "",
              a.phone ?? "",
              a.created_at.slice(0, 10),
              String(a.orders),
              String(a.spent),
            ]),
          ]
        : [
            ["Name", "Phone", "Email", "Destination", "Source", "Date"],
            ...leads.map((l) => [
              l.name,
              l.phone,
              l.email ?? "",
              l.destination ?? "",
              sourceOf(l),
              l.created_at.slice(0, 10),
            ]),
          ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `kashmirvale-${tab}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <>
      <PageHeader
        title="Customers"
        description="People with an account, and everyone who sent an enquiry or popup lead."
        actions={
          <button
            onClick={exportCsv}
            className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted"
          >
            Export CSV
          </button>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          data-active={tab === "accounts"}
          onClick={() => setTab("accounts")}
          className="chip text-xs"
        >
          Accounts ({d?.profiles.length ?? 0})
        </button>
        <button
          data-active={tab === "leads"}
          onClick={() => setTab("leads")}
          className="chip text-xs"
        >
          Leads ({d?.enquiries.length ?? 0})
        </button>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, phone…"
          className="ml-auto h-10 w-72 rounded-full border border-input bg-background px-4 text-sm"
        />
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        {q.isLoading ? (
          <p className="p-6 text-sm text-muted-foreground">Loading…</p>
        ) : tab === "accounts" ? (
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Paid orders</th>
                <th className="px-4 py-3">Total spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {accounts.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{a.full_name || "—"}</p>
                    <p className="text-xs text-muted-foreground">{a.email}</p>
                  </td>
                  <td className="px-4 py-3">{a.phone || "—"}</td>
                  <td className="px-4 py-3">
                    {new Date(a.created_at).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-4 py-3">{a.orders}</td>
                  <td className="px-4 py-3 font-semibold">{a.spent ? formatINR(a.spent) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Lead</th>
                <th className="px-4 py-3">Interested in</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {leads.map((l, i) => (
                <tr key={i}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{l.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {l.phone}
                      {l.email ? ` · ${l.email}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3">{l.destination || "—"}</td>
                  <td className="px-4 py-3">
                    <Pill tone="purple">{sourceOf(l)}</Pill>
                  </td>
                  <td className="px-4 py-3">
                    {new Date(l.created_at).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <a
                      href={`https://wa.me/${l.phone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-link"
                    >
                      WhatsApp →
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
