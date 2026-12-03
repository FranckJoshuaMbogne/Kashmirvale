import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  parseAiSettings,
  parseFeatureFlags,
  parsePaymentSettings,
  type SecretKey,
} from "@/lib/settings";

/**
 * Untyped service-role client for tables added after the generated types
 * (app_secrets, payment_events, ai_usage, new order columns).
 * Server-only: bypasses RLS.
 */
export function db(): SupabaseClient {
  return supabaseAdmin as unknown as SupabaseClient;
}

export async function getConfig(key: string): Promise<unknown> {
  const { data } = await db().from("site_config").select("value").eq("key", key).maybeSingle();
  return data?.value ?? null;
}

export const getPaymentSettings = async () =>
  parsePaymentSettings(await getConfig("payment_settings"));
export const getFeatureFlags = async () => parseFeatureFlags(await getConfig("feature_flags"));
export const getAiSettings = async () => parseAiSettings(await getConfig("ai_settings"));

/** Secret from the admin portal first, falling back to an environment variable of the same name. */
export async function getSecret(key: SecretKey): Promise<string | null> {
  const { data } = await db().from("app_secrets").select("value").eq("key", key).maybeSingle();
  const value = (data?.value as string | undefined) ?? process.env[key] ?? null;
  return value && value.trim() ? value.trim() : null;
}

export async function getRoles(userId: string): Promise<string[]> {
  const { data } = await db().from("user_roles").select("role").eq("user_id", userId);
  return (data ?? []).map((r: { role: string }) => r.role);
}

export async function assertSuperAdmin(userId: string) {
  const roles = await getRoles(userId);
  if (!roles.includes("super_admin")) throw new Error("Forbidden: super admin only");
}

export async function assertAdmin(userId: string) {
  const roles = await getRoles(userId);
  if (!roles.includes("super_admin") && !roles.includes("admin"))
    throw new Error("Forbidden: admin only");
}

/** Best-effort caller identity for guest rate limits (hashed, never stored raw). */
export async function clientKey(): Promise<string> {
  const req = getRequest();
  const h = req?.headers;
  const ip =
    h?.get("cf-connecting-ip") ??
    h?.get("x-real-ip") ??
    h?.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const ua = h?.get("user-agent") ?? "";
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${ip}|${ua}`));
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

/** Throws when the caller has used up today's allowance; otherwise records one use. */
export async function consumeAiQuota(
  kind: "planner" | "assistant",
  limit: number,
  who: { userId?: string | null; clientKey?: string },
) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  let q = db()
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("kind", kind)
    .gte("created_at", since);
  q = who.userId ? q.eq("user_id", who.userId) : q.eq("client_key", who.clientKey ?? "unknown");
  const { count } = await q;
  if ((count ?? 0) >= limit) {
    throw new Error(
      "DAILY_LIMIT: You've reached today's limit. Please try again tomorrow or message our team.",
    );
  }
  await db()
    .from("ai_usage")
    .insert({
      kind,
      user_id: who.userId ?? null,
      client_key: who.userId ? null : (who.clientKey ?? null),
    });
}
