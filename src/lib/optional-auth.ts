import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";

/**
 * Like requireSupabaseAuth, but lets guests through with userId = null.
 * Used by the public AI assistant so signed-in users get a higher limit.
 */
export const optionalSupabaseAuth = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    let userId: string | null = null;
    const auth = getRequest()?.headers.get("authorization");
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (auth?.startsWith("Bearer ") && url && key) {
      const token = auth.slice(7);
      if (token.split(".").length === 3) {
        const client = createClient(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data } = await client.auth.getClaims(token);
        userId = (data?.claims?.sub as string | undefined) ?? null;
      }
    }
    return next({ context: { userId } });
  },
);
