import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { secretDefs, type SecretKey } from "@/lib/settings";
import { assertSuperAdmin, db, getPaymentSettings, getSecret } from "@/lib/server/db.server";
import { generate, listGeminiModels } from "@/lib/server/gemini.server";

const secretKeys = secretDefs.map((s) => s.key) as [SecretKey, ...SecretKey[]];

function mask(v: string) {
  if (v.length <= 8) return "••••";
  return `${v.slice(0, 4)}••••••${v.slice(-4)}`;
}

/** Which secrets are set (masked). Never returns raw values. */
export const listSecrets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.userId);
    const { data } = await db().from("app_secrets").select("key,value,updated_at");
    const rows = (data ?? []) as { key: string; value: string; updated_at: string }[];
    return secretDefs.map((def) => {
      const row = rows.find((r) => r.key === def.key);
      const fromEnv = !row && Boolean(process.env[def.key]);
      return {
        key: def.key,
        set: Boolean(row) || fromEnv,
        source: row ? ("admin" as const) : fromEnv ? ("environment" as const) : null,
        preview: row ? mask(row.value) : fromEnv ? "set in hosting environment" : null,
        updatedAt: row?.updated_at ?? null,
      };
    });
  });

export const saveSecret = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ key: z.enum(secretKeys), value: z.string().trim().min(8).max(4000) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const { error } = await db().from("app_secrets").upsert({
      key: data.key,
      value: data.value,
      updated_at: new Date().toISOString(),
      updated_by: context.userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteSecret = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ key: z.enum(secretKeys) }).parse(input))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    await db().from("app_secrets").delete().eq("key", data.key);
    return { ok: true };
  });

/** "Test connection" buttons in the admin portal. */
export const testIntegration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ target: z.enum(["gemini", "razorpay", "paypal"]) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    try {
      if (data.target === "gemini") {
        const key = await getSecret("GEMINI_API_KEY");
        if (!key) return { ok: false, message: "No Gemini API key saved yet." };
        const models = await listGeminiModels(key);
        const reply = await generate({
          system: "Reply with one short friendly sentence.",
          turns: [{ role: "user", text: "Say hello from Kashmir." }],
          maxOutputTokens: 60,
        });
        return { ok: true, message: `Connected. Reply: "${reply.trim().slice(0, 120)}"`, models };
      }
      const settings = await getPaymentSettings();
      if (data.target === "razorpay") {
        const secret = await getSecret("RAZORPAY_KEY_SECRET");
        if (!settings.razorpay_key_id || !secret)
          return {
            ok: false,
            message: "Add the Razorpay Key ID (Payments) and Key Secret (API keys) first.",
          };
        const res = await fetch("https://api.razorpay.com/v1/orders?count=1", {
          headers: { authorization: "Basic " + btoa(`${settings.razorpay_key_id}:${secret}`) },
        });
        return res.ok
          ? {
              ok: true,
              message: `Razorpay keys accepted (${settings.razorpay_key_id.startsWith("rzp_live") ? "LIVE" : "TEST"} mode).`,
            }
          : { ok: false, message: `Razorpay rejected the keys (${res.status}).` };
      }
      const secret = await getSecret("PAYPAL_CLIENT_SECRET");
      if (!settings.paypal_client_id || !secret)
        return {
          ok: false,
          message: "Add the PayPal Client ID (Payments) and Client Secret (API keys) first.",
        };
      const base =
        settings.mode === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
      const res = await fetch(`${base}/v1/oauth2/token`, {
        method: "POST",
        headers: {
          authorization: "Basic " + btoa(`${settings.paypal_client_id}:${secret}`),
          "content-type": "application/x-www-form-urlencoded",
        },
        body: "grant_type=client_credentials",
      });
      return res.ok
        ? {
            ok: true,
            message: `PayPal credentials accepted (${settings.mode === "live" ? "LIVE" : "SANDBOX"}).`,
          }
        : {
            ok: false,
            message: `PayPal rejected the credentials (${res.status}). Check that mode (test/live) matches the keys.`,
          };
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : "Test failed" };
    }
  });
