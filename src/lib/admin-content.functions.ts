import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertAdmin, db } from "@/lib/server/db.server";

export type AdminReview = {
  id: string;
  author_name: string;
  destination: string | null;
  rating: number;
  comment: string;
  approved: boolean;
  created_at: string;
  user_id: string;
};

/** All reviews (approved and pending) for the admin portal. */
export const adminListReviews = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const { data, error } = await db()
      .from("reviews")
      .select("id,author_name,destination,rating,comment,approved,created_at,user_id")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminReview[];
  });

const reviewInput = z.object({
  author_name: z.string().trim().min(1).max(80),
  destination: z.string().trim().max(80).optional().default(""),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(1000),
  approved: z.boolean().default(true),
  created_at: z.string().datetime().optional(),
});

/**
 * Add a review on a customer's behalf (e.g. copied from Google or WhatsApp with their consent).
 * Stored under the admin's user id, shown with the customer's name.
 */
export const adminCreateReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => reviewInput.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { error } = await db()
      .from("reviews")
      .insert({
        user_id: context.userId,
        author_name: data.author_name,
        destination: data.destination || null,
        rating: data.rating,
        comment: data.comment,
        approved: data.approved,
        ...(data.created_at ? { created_at: data.created_at } : {}),
      });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminUpdateReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ id: z.string().uuid(), patch: reviewInput.partial() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const patch = {
      ...data.patch,
      destination: data.patch.destination === "" ? null : data.patch.destination,
    };
    const { error } = await db().from("reviews").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDeleteReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { error } = await db().from("reviews").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
