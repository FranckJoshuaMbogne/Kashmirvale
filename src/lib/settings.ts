import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

/** Public, non-secret payment settings (stored in site_config.payment_settings). */
export type PaymentSettings = {
  mode: "test" | "live";
  currency: "INR";
  razorpay_enabled: boolean;
  /** Razorpay Key ID is public by design (it is sent to the browser by Razorpay Checkout). */
  razorpay_key_id: string;
  razorpay_methods: { card: boolean; upi: boolean; netbanking: boolean; wallet: boolean };
  paypal_enabled: boolean;
  /** PayPal Client ID is public by design (used by the PayPal JS SDK). */
  paypal_client_id: string;
  /** Currency charged through PayPal (INR is only accepted between Indian PayPal accounts). */
  paypal_currency: string;
  /** INR → PayPal currency rate used when the live rate service is unreachable. */
  paypal_fx_fallback: number;
};

export const defaultPaymentSettings: PaymentSettings = {
  mode: "test",
  currency: "INR",
  razorpay_enabled: false,
  razorpay_key_id: "",
  razorpay_methods: { card: true, upi: true, netbanking: true, wallet: false },
  paypal_enabled: false,
  paypal_client_id: "",
  paypal_currency: "USD",
  paypal_fx_fallback: 0.012,
};

export type FeatureFlags = {
  shop: boolean;
  packages: boolean;
  ai_planner: boolean;
  ai_assistant: boolean;
  reviews: boolean;
  enquiry_form: boolean;
  customer_chat: boolean;
  whatsapp_button: boolean;
  discount_codes: boolean;
};

export const defaultFeatureFlags: FeatureFlags = {
  shop: true,
  packages: true,
  ai_planner: true,
  ai_assistant: true,
  reviews: true,
  enquiry_form: true,
  customer_chat: true,
  whatsapp_button: true,
  discount_codes: true,
};

export const featureLabels: Record<keyof FeatureFlags, { label: string; help: string }> = {
  shop: { label: "Souvenir shop", help: "Shop page, cart and checkout for crafts." },
  packages: { label: "Travel packages", help: "Curated package cards on the home page." },
  ai_planner: { label: "AI itinerary planner", help: "Day-by-day trip builder (signed-in users)." },
  ai_assistant: { label: "AI travel assistant", help: "Floating chat assistant on public pages." },
  reviews: { label: "Traveller reviews", help: "Reviews section and review submission." },
  enquiry_form: { label: "Trip enquiry form", help: "Free quote form on the home page." },
  customer_chat: {
    label: "Customer ↔ team chat",
    help: "Signed-in customers can message your team.",
  },
  whatsapp_button: { label: "WhatsApp contact", help: "WhatsApp link next to the enquiry form." },
  discount_codes: {
    label: "Discount codes at checkout",
    help: "Show the promo-code field at checkout.",
  },
};

export type AiSettings = {
  provider: "gemini" | "lovable";
  model: string;
  assistant_name: string;
  planner_daily_limit: number;
  assistant_daily_limit_user: number;
  assistant_daily_limit_guest: number;
};

export const defaultAiSettings: AiSettings = {
  provider: "gemini",
  model: "gemini-flash-latest",
  assistant_name: "Vale",
  planner_daily_limit: 5,
  assistant_daily_limit_user: 40,
  assistant_daily_limit_guest: 15,
};

/** Every secret the admin portal can manage. Values live in public.app_secrets (server-only). */
export const secretDefs = [
  {
    key: "GEMINI_API_KEY",
    label: "Google Gemini API key",
    group: "AI",
    help: "Free key from Google AI Studio (aistudio.google.com → Get API key).",
  },
  {
    key: "RAZORPAY_KEY_SECRET",
    label: "Razorpay Key Secret",
    group: "Payments",
    help: "Razorpay Dashboard → Account & Settings → API Keys. Pairs with the Key ID set under Payments.",
  },
  {
    key: "RAZORPAY_WEBHOOK_SECRET",
    label: "Razorpay Webhook Secret",
    group: "Payments",
    help: "The secret you type when creating the webhook in Razorpay.",
  },
  {
    key: "PAYPAL_CLIENT_SECRET",
    label: "PayPal Client Secret",
    group: "Payments",
    help: "developer.paypal.com → Apps & Credentials. Pairs with the Client ID set under Payments.",
  },
  {
    key: "OPENROUTESERVICE_API_KEY",
    label: "openrouteservice API key (optional)",
    group: "Travel data",
    help: "Real drive times between destinations for the planner. Free at openrouteservice.org.",
  },
] as const;

export type SecretKey = (typeof secretDefs)[number]["key"];

function merge<T extends object>(fallback: T, stored: unknown): T {
  if (!stored || typeof stored !== "object") return fallback;
  return { ...fallback, ...(stored as Partial<T>) };
}

export function parsePaymentSettings(v: unknown): PaymentSettings {
  const p = merge(defaultPaymentSettings, v);
  return {
    ...p,
    razorpay_methods: merge(
      defaultPaymentSettings.razorpay_methods,
      (v as PaymentSettings | null)?.razorpay_methods,
    ),
  };
}
export const parseFeatureFlags = (v: unknown) => merge(defaultFeatureFlags, v);
export const parseAiSettings = (v: unknown) => merge(defaultAiSettings, v);

function useSetting<T>(key: string, parse: (v: unknown) => T) {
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
    staleTime: 60_000,
  });
  return { data: parse(q.data), isLoading: q.isLoading, refetch: q.refetch };
}

export const usePaymentSettings = () => useSetting("payment_settings", parsePaymentSettings);
export const useFeatureFlags = () => useSetting("feature_flags", parseFeatureFlags);
export const useAiSettings = () => useSetting("ai_settings", parseAiSettings);
