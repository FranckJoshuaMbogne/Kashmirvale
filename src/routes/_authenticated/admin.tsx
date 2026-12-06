import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  BookOpen,
  Compass,
  CreditCard,
  ExternalLink,
  Home,
  Headset,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  MessagesSquare,
  Moon,
  Percent,
  Plane,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Sun,
  ToggleRight,
  Users,
  UserCog,
  X,
} from "lucide-react";
import { Toaster } from "sonner";
import logoEmblem from "@/assets/logo-emblem.png";
import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { Chat } from "@/components/Chat";
import { EntityManager } from "@/components/admin/EntityManager";
import { OrdersPanel } from "@/components/admin/OrdersPanel";
import { TripsPanel } from "@/components/admin/TripsPanel";
import { PaymentsPanel } from "@/components/admin/PaymentsPanel";
import { ApiKeysPanel } from "@/components/admin/ApiKeysPanel";
import { FeaturesPanel } from "@/components/admin/FeaturesPanel";
import { UsersPanel } from "@/components/admin/UsersPanel";
import { AnalyticsPage, CustomersPage, DashboardOverview } from "@/components/admin/Analytics";
import {
  DestinationsManager,
  ExperiencesManager,
  ProductsManager,
} from "@/components/admin/CatalogManagers";
import {
  ContactSocialEditor,
  HomepageEditor,
  PackagesFaqEditor,
  ReviewsManager,
} from "@/components/admin/ContentEditors";
import { EnquiriesPage } from "@/components/admin/EnquiriesPage";
import { PageHeader } from "@/components/admin/kit";

type Nav = {
  id: string;
  label: string;
  icon: typeof Home;
  superOnly?: boolean;
  badge?: "enquiries" | "reviews" | "chats" | "tickets";
};

const groups: { title: string; items: Nav[] }[] = [
  {
    title: "Overview",
    items: [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard },
      { id: "analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    title: "Sales",
    items: [
      { id: "tickets", label: "Chat tickets", icon: Headset, badge: "tickets" },
      { id: "enquiries", label: "Enquiries & leads", icon: Inbox, badge: "enquiries" },
      { id: "orders", label: "Orders", icon: ShoppingBag },
      { id: "customers", label: "Customers", icon: Users },
      { id: "trips", label: "AI trip requests", icon: Plane },
      { id: "messages", label: "Messages", icon: MessagesSquare, badge: "chats" },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { id: "destinations", label: "Destinations & trips", icon: Map },
      { id: "experiences", label: "Experiences", icon: Sparkles },
      { id: "packages", label: "Packages & FAQ", icon: BookOpen },
      { id: "products", label: "Shop products", icon: Store },
    ],
  },
  {
    title: "Website",
    items: [
      { id: "homepage", label: "Homepage & banner", icon: Home },
      { id: "reviews", label: "Reviews", icon: Star, badge: "reviews" },
      { id: "discounts", label: "Discount codes", icon: Percent },
    ],
  },
  {
    title: "Settings",
    items: [
      { id: "settings", label: "General", icon: Settings },
      { id: "users", label: "Team & roles", icon: UserCog },
      { id: "payments", label: "Payments", icon: CreditCard, superOnly: true },
      { id: "integrations", label: "API keys & AI", icon: KeyRound, superOnly: true },
      { id: "features", label: "Features", icon: ToggleRight, superOnly: true },
    ],
  },
];

const all = groups.flatMap((g) => g.items);
/** Old tab names (bookmarks, links in emails) keep working. */
const legacy: Record<string, string> = {
  content: "destinations",
  shop: "products",
  marketing: "discounts",
  design: "homepage",
};

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: z.object({ tab: z.string().optional() }),
  head: () => ({
    meta: [{ title: "Admin — KashmirVale" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminPortal,
});

function useBadges(enabled: boolean) {
  return useQuery({
    enabled,
    queryKey: ["admin", "badges"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const [e, r, c, t] = await Promise.all([
        supabase
          .from("enquiries" as never)
          .select("id", { count: "exact", head: true })
          .eq("status" as never, "new" as never),
        supabase.from("reviews").select("id", { count: "exact", head: true }).eq("approved", false),
        supabase
          .from("chat_threads")
          .select("id", { count: "exact", head: true })
          .eq("status", "open"),
        supabase
          .from("enquiries" as never)
          .select("id", { count: "exact", head: true })
          .eq("status" as never, "new" as never)
          .like("message" as never, "[AI chat ticket]%"),
      ]);
      return {
        enquiries: Math.max(0, (e.count ?? 0) - (t.count ?? 0)),
        reviews: r.count ?? 0,
        chats: c.count ?? 0,
        tickets: t.count ?? 0,
      };
    },
  });
}

function AdminPortal() {
  const { isAdmin, isSuperAdmin, loading, signOut, user } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const { tab: rawTab = "overview" } = Route.useSearch();
  const tab = legacy[rawTab] ?? rawTab;
  const [mobileOpen, setMobileOpen] = useState(false);
  const badges = useBadges(isAdmin);

  useEffect(() => {
    if (!loading && !isAdmin) navigate({ to: "/dashboard" });
  }, [isAdmin, loading, navigate]);
  useEffect(() => setMobileOpen(false), [tab]);

  if (loading || !isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center text-muted-foreground">
        Loading…
      </main>
    );
  }

  const current = all.find((t) => t.id === tab) ?? all[0];
  const allowed = !current.superOnly || isSuperAdmin;
  const name = String(user?.user_metadata?.full_name ?? user?.email?.split("@")[0] ?? "");
  const initials = name.slice(0, 2).toUpperCase() || "AD";

  const sidebar = (
    <div className="flex h-full flex-col bg-brand-deep text-white">
      <div className="flex items-center gap-3 px-5 py-5">
        <img src={logoEmblem} alt="" width={40} height={40} className="size-10 object-contain" />
        <div className="leading-tight">
          <p className="font-display font-bold">KashmirVale</p>
          <p className="text-[0.65rem] uppercase tracking-[0.18em] text-white/60">Admin</p>
        </div>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {groups.map((g) => {
          const items = g.items.filter((t) => !t.superOnly || isSuperAdmin);
          if (!items.length) return null;
          return (
            <div key={g.title}>
              <p className="px-3 pb-1.5 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-white/45">
                {g.title}
              </p>
              <ul className="space-y-0.5">
                {items.map((t) => {
                  const count = t.badge ? (badges.data?.[t.badge] ?? 0) : 0;
                  const active = t.id === current.id;
                  return (
                    <li key={t.id}>
                      <Link
                        to="/admin"
                        search={{ tab: t.id }}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${active ? "bg-white text-brand-deep" : "text-white/80 hover:bg-white/10 hover:text-white"}`}
                      >
                        <t.icon className="size-4" />
                        <span className="flex-1">{t.label}</span>
                        {count > 0 && (
                          <span
                            className={`rounded-full px-1.5 text-[0.65rem] font-bold ${active ? "bg-brand text-white" : "bg-saffron text-ink"}`}
                          >
                            {count}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="space-y-1 border-t border-white/10 p-3">
        <Link
          to="/"
          target="_blank"
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/80 hover:bg-white/10"
        >
          <Compass className="size-4" /> View website <ExternalLink className="ml-auto size-3.5" />
        </Link>
        <button
          onClick={async () => {
            await signOut();
            navigate({ to: "/" });
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/80 hover:bg-white/10"
        >
          <LogOut className="size-4" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <>
      <Toaster position="top-center" richColors />
      <div className="min-h-screen bg-muted/40 lg:grid lg:grid-cols-[16.5rem_1fr]">
        <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen">{sidebar}</aside>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              aria-label="Close menu"
              className="absolute inset-0 bg-black/50"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="absolute inset-y-0 left-0 w-72">{sidebar}</aside>
          </div>
        )}

        <div className="min-w-0">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur lg:px-8">
            <button
              className="rounded-lg p-2 hover:bg-muted lg:hidden"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
            >
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
            <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
              Admin <span className="mx-1">/</span>{" "}
              <span className="font-semibold text-foreground">{current.label}</span>
            </nav>
            <div className="ml-auto flex items-center gap-1">
              <Link
                to="/admin"
                search={{ tab: "enquiries" }}
                className="relative rounded-full p-2 hover:bg-muted"
                aria-label="New enquiries"
              >
                <Inbox className="size-5" />
                {(badges.data?.enquiries ?? 0) > 0 && (
                  <span className="absolute right-1 top-1 size-2 rounded-full bg-saffron" />
                )}
              </Link>
              <button
                onClick={toggle}
                aria-label="Toggle theme"
                className="rounded-full p-2 hover:bg-muted"
              >
                {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
              </button>
              <div className="ml-2 flex items-center gap-2">
                <span className="flex size-9 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                  {initials}
                </span>
                <span className="hidden text-left leading-tight sm:block">
                  <span className="block text-sm font-semibold">{name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {isSuperAdmin ? "Super admin" : "Admin"}
                  </span>
                </span>
              </div>
            </div>
          </header>

          <main className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
            {allowed ? (
              <Page tab={current.id} userName={name} />
            ) : (
              <PageHeader
                title="Super admin only"
                description="Ask a super admin for access to this section."
              />
            )}
          </main>
        </div>
      </div>
    </>
  );
}

function Page({ tab, userName }: { tab: string; userName: string }): ReactNode {
  switch (tab) {
    case "overview":
      return <DashboardOverview userName={userName.split(" ")[0]} />;
    case "analytics":
      return <AnalyticsPage />;
    case "enquiries":
      return <EnquiriesPage />;
    case "tickets":
      return <EnquiriesPage tickets />;
    case "orders":
      return (
        <>
          <PageHeader title="Orders" description="Payments, statuses and refunds." />
          <OrdersPanel />
        </>
      );
    case "customers":
      return <CustomersPage />;
    case "trips":
      return (
        <>
          <PageHeader
            title="AI trip requests"
            description="Itineraries generated by the AI planner."
          />
          <TripsPanel />
        </>
      );
    case "messages":
      return (
        <>
          <PageHeader
            title="Messages"
            description="Conversations started by signed-in customers."
          />
          <div className="rounded-2xl border border-border bg-card p-4">
            <Chat mode="admin" />
          </div>
        </>
      );
    case "destinations":
      return <DestinationsManager />;
    case "experiences":
      return <ExperiencesManager />;
    case "packages":
      return <PackagesFaqEditor />;
    case "products":
      return <ProductsManager />;
    case "homepage":
      return <HomepageEditor />;
    case "reviews":
      return <ReviewsManager />;
    case "discounts":
      return (
        <>
          <PageHeader
            title="Discount codes"
            description="Codes customers enter at checkout. They are checked on the server."
          />
          <EntityManager
            table="discount_codes"
            title="Discount codes"
            fields={[
              { key: "code", label: "Code" },
              { key: "description", label: "Description" },
              { key: "percent_off", label: "% off", type: "number" },
              { key: "amount_off", label: "₹ off", type: "number" },
              { key: "max_uses", label: "Max uses", type: "number" },
              { key: "active", label: "Active", type: "boolean" },
            ]}
          />
        </>
      );
    case "settings":
      return (
        <>
          <PageHeader
            title="General settings"
            description="Contact details and social links used across the website."
          />
          <ContactSocialEditor />
        </>
      );
    case "users":
      return (
        <>
          <PageHeader title="Team & roles" description="Who can access the admin portal." />
          <UsersPanel />
        </>
      );
    case "payments":
      return (
        <>
          <PageHeader title="Payments" description="UPI, cards and PayPal." />
          <PaymentsPanel />
        </>
      );
    case "integrations":
      return (
        <>
          <PageHeader
            title="API keys & AI"
            description="Keys are stored securely and never shown in full."
          />
          <ApiKeysPanel />
        </>
      );
    case "features":
      return (
        <>
          <PageHeader title="Features" description="Turn website sections and tools on or off." />
          <FeaturesPanel />
        </>
      );
    default:
      return <DashboardOverview userName={userName} />;
  }
}
