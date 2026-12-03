import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  CreditCard,
  ExternalLink,
  KeyRound,
  LayoutTemplate,
  LogOut,
  Mail,
  Megaphone,
  MessagesSquare,
  Palette,
  Plane,
  ShieldCheck,
  ShoppingBag,
  Store,
  ToggleRight,
  Users,
} from "lucide-react";
import { Toaster } from "sonner";
import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { formatINR } from "@/lib/products";
import { saveConfig } from "@/lib/site-content";
import { Chat } from "@/components/Chat";
import { EntityManager } from "@/components/admin/EntityManager";
import { ContentControlPanel } from "@/components/admin/ContentControlPanel";
import { EnquiryReviewModeration } from "@/components/admin/EnquiryReviewModeration";
import { SiteSectionsEditor, ThemeEditor } from "@/components/admin/SiteSectionsEditor";
import { OrdersPanel } from "@/components/admin/OrdersPanel";
import { TripsPanel } from "@/components/admin/TripsPanel";
import { PaymentsPanel } from "@/components/admin/PaymentsPanel";
import { ApiKeysPanel } from "@/components/admin/ApiKeysPanel";
import { FeaturesPanel } from "@/components/admin/FeaturesPanel";
import { UsersPanel } from "@/components/admin/UsersPanel";
import { Panel, SaveButton, StatusBadge, TextField } from "@/components/admin/ui";

const tabs = [
  { id: "overview", label: "Overview", icon: BarChart3, group: "Business", superOnly: false },
  { id: "orders", label: "Orders", icon: ShoppingBag, group: "Business", superOnly: false },
  { id: "trips", label: "AI trip requests", icon: Plane, group: "Business", superOnly: false },
  {
    id: "enquiries",
    label: "Enquiries & reviews",
    icon: Mail,
    group: "Business",
    superOnly: false,
  },
  {
    id: "messages",
    label: "Customer messages",
    icon: MessagesSquare,
    group: "Business",
    superOnly: false,
  },
  {
    id: "content",
    label: "Destinations, packages & FAQ",
    icon: LayoutTemplate,
    group: "Website",
    superOnly: false,
  },
  { id: "shop", label: "Shop products", icon: Store, group: "Website", superOnly: false },
  {
    id: "marketing",
    label: "Promotions & discounts",
    icon: Megaphone,
    group: "Website",
    superOnly: false,
  },
  { id: "design", label: "Design & sections", icon: Palette, group: "Website", superOnly: false },
  { id: "users", label: "Users & roles", icon: Users, group: "Settings", superOnly: false },
  { id: "payments", label: "Payments", icon: CreditCard, group: "Settings", superOnly: true },
  {
    id: "integrations",
    label: "API keys & AI",
    icon: KeyRound,
    group: "Settings",
    superOnly: true,
  },
  { id: "features", label: "Features", icon: ToggleRight, group: "Settings", superOnly: true },
] as const;

type TabId = (typeof tabs)[number]["id"];
const tabIds = tabs.map((t) => t.id) as [TabId, ...TabId[]];

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: z.object({ tab: z.enum(tabIds).optional() }),
  head: () => ({
    meta: [{ title: "Admin — KashmirVale" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminPortal,
});

function AdminPortal() {
  const { isAdmin, isSuperAdmin, loading, signOut, user } = useAuth();
  const navigate = useNavigate();
  const { tab = "overview" } = Route.useSearch();

  useEffect(() => {
    if (!loading && !isAdmin) navigate({ to: "/dashboard" });
  }, [isAdmin, loading, navigate]);

  const current = tabs.find((t) => t.id === tab) ?? tabs[0];
  const allowed = !current.superOnly || isSuperAdmin;

  if (loading || !isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center text-muted-foreground">
        Loading…
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 lg:grid lg:grid-cols-[17rem_1fr]">
      <Toaster position="top-center" richColors />
      <aside className="border-b border-border bg-card lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-2 px-5 py-5">
          <ShieldCheck className="size-6 text-gold" />
          <div>
            <p className="font-display font-bold leading-tight">KashmirVale admin</p>
            <p className="text-xs text-muted-foreground">
              {isSuperAdmin ? "Super admin" : "Admin"} · {user?.email}
            </p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:block lg:space-y-4 lg:overflow-visible">
          {(["Business", "Website", "Settings"] as const).map((g) => (
            <div key={g} className="flex gap-1 lg:block lg:space-y-1">
              <p className="hidden px-3 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground lg:block">
                {g}
              </p>
              {tabs
                .filter((t) => t.group === g && (!t.superOnly || isSuperAdmin))
                .map((t) => (
                  <Link
                    key={t.id}
                    to="/admin"
                    search={{ tab: t.id }}
                    className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${tab === t.id ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"}`}
                  >
                    <t.icon className="size-4" /> {t.label}
                  </Link>
                ))}
            </div>
          ))}
        </nav>
        <div className="hidden space-y-1 border-t border-border p-3 lg:block">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted"
          >
            <ExternalLink className="size-4" /> View website
          </Link>
          <button
            onClick={async () => {
              await signOut();
              navigate({ to: "/" });
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      </aside>

      <main className="min-w-0 px-4 py-8 lg:px-10">
        <h1 className="mb-6 font-display text-3xl font-bold text-foreground">{current.label}</h1>
        {!allowed ? (
          <Panel
            title="Super admin only"
            description="Ask a super admin for access to this section."
          >
            <span />
          </Panel>
        ) : (
          <TabContent tab={tab} />
        )}
      </main>
    </div>
  );
}

function TabContent({ tab }: { tab: TabId }): ReactNode {
  switch (tab) {
    case "overview":
      return <Overview />;
    case "orders":
      return <OrdersPanel />;
    case "trips":
      return <TripsPanel />;
    case "enquiries":
      return <EnquiryReviewModeration />;
    case "messages":
      return (
        <Panel
          title="Customer messages"
          description="Conversations started by signed-in customers."
        >
          <Chat mode="admin" />
        </Panel>
      );
    case "content":
      return (
        <div className="grid gap-6">
          <ContentControlPanel />
          <SocialLinksPanel />
        </div>
      );
    case "shop":
      return (
        <EntityManager
          table="shop_items"
          title="Shop products"
          fields={[
            { key: "name", label: "Name" },
            { key: "tagline", label: "Tagline" },
            { key: "price", label: "Price (₹)", type: "number" },
            { key: "image_url", label: "Image URL" },
            { key: "category", label: "Category" },
            { key: "active", label: "Active", type: "boolean" },
          ]}
        />
      );
    case "marketing":
      return (
        <div className="grid gap-6">
          <EntityManager
            table="promotions"
            title="Promotions"
            fields={[
              { key: "title", label: "Title" },
              { key: "description", label: "Description" },
              { key: "image_url", label: "Image URL" },
              { key: "badge", label: "Badge" },
              { key: "sort_order", label: "Order", type: "number" },
              { key: "active", label: "Active", type: "boolean" },
            ]}
          />
          <EntityManager
            table="discount_codes"
            title="Discount codes (checked by the server at checkout)"
            fields={[
              { key: "code", label: "Code" },
              { key: "description", label: "Description" },
              { key: "percent_off", label: "% off", type: "number" },
              { key: "amount_off", label: "₹ off", type: "number" },
              { key: "max_uses", label: "Max uses", type: "number" },
              { key: "active", label: "Active", type: "boolean" },
            ]}
          />
        </div>
      );
    case "design":
      return (
        <div className="grid gap-6">
          <ThemeEditor />
          <SiteSectionsEditor />
        </div>
      );
    case "users":
      return <UsersPanel />;
    case "payments":
      return <PaymentsPanel />;
    case "integrations":
      return <ApiKeysPanel />;
    case "features":
      return <FeaturesPanel />;
  }
}

function Overview() {
  const [s, setS] = useState({ users: 0, revenue: 0, paid: 0, pending: 0, trips: 0, enquiries: 0 });
  const [recent, setRecent] = useState<
    {
      id: string;
      status: string;
      total: number;
      contact_name: string | null;
      contact_email: string | null;
      created_at: string;
    }[]
  >([]);

  useEffect(() => {
    (async () => {
      const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
      const [u, o, t, e, r] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("status,total").gte("created_at", since),
        supabase
          .from("trip_requests")
          .select("id", { count: "exact", head: true })
          .gte("created_at", since),
        supabase
          .from("enquiries" as never)
          .select("id", { count: "exact", head: true })
          .eq("status" as never, "new" as never),
        supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(8),
      ]);
      const orders = (o.data ?? []) as { status: string; total: number }[];
      const paidStates = ["paid", "confirmed", "fulfilled"];
      setS({
        users: u.count ?? 0,
        revenue: orders
          .filter((x) => paidStates.includes(x.status))
          .reduce((n, x) => n + x.total, 0),
        paid: orders.filter((x) => paidStates.includes(x.status)).length,
        pending: orders.filter((x) => x.status === "pending").length,
        trips: t.count ?? 0,
        enquiries: e.count ?? 0,
      });
      setRecent((r.data ?? []) as unknown as typeof recent);
    })();
  }, []);

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <Stat label="Revenue (30 days)" value={formatINR(s.revenue)} />
        <Stat label="Paid orders (30d)" value={s.paid} />
        <Stat label="Unpaid checkouts (30d)" value={s.pending} />
        <Stat label="AI itineraries (30d)" value={s.trips} />
        <Stat label="New enquiries" value={s.enquiries} />
        <Stat label="Registered users" value={s.users} />
      </div>
      <Panel
        title="Latest orders"
        actions={
          <Link
            to="/admin"
            search={{ tab: "orders" }}
            className="text-sm font-semibold text-primary"
          >
            All orders →
          </Link>
        }
      >
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-border text-sm">
            {recent.map((o) => (
              <li key={o.id} className="flex items-center justify-between py-2">
                <span>
                  {o.contact_name ?? o.contact_email ?? "—"}{" "}
                  <span className="text-muted-foreground">
                    · {new Date(o.created_at).toLocaleDateString("en-IN")}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-semibold">{formatINR(o.total)}</span>
                  <StatusBadge status={o.status} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-bold text-foreground">{value}</p>
    </div>
  );
}

function SocialLinksPanel() {
  const [social, setSocial] = useState({ instagram: "", facebook: "", twitter: "", youtube: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    supabase
      .from("site_config")
      .select("value")
      .eq("key", "social_links")
      .maybeSingle()
      .then(({ data }) => {
        if (data?.value) setSocial((s) => ({ ...s, ...(data.value as object) }));
      });
  }, []);
  async function save() {
    setBusy(true);
    try {
      await saveConfig("social_links", social);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel title="Social media links" actions={<SaveButton onClick={save} busy={busy} />}>
      <div className="grid gap-3 sm:grid-cols-2">
        {(Object.keys(social) as (keyof typeof social)[]).map((k) => (
          <TextField
            key={k}
            label={k[0].toUpperCase() + k.slice(1)}
            value={social[k]}
            placeholder="https://"
            onChange={(v) => setSocial({ ...social, [k]: v })}
          />
        ))}
      </div>
    </Panel>
  );
}
