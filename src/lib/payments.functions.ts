import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  capturePaypal,
  createPaypalOrder,
  createPendingOrder,
  createRazorpayOrder,
  priceCart,
  verifyRazorpayCheckout,
} from "@/lib/server/payments.server";

const Cart = z
  .array(z.object({ id: z.string().min(1).max(80), qty: z.number().int().min(1).max(20) }))
  .min(1)
  .max(50);

/** Server-checked totals for the checkout summary (also validates a discount code). */
export const quoteCart = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ items: Cart, code: z.string().max(40).optional() }).parse(input),
  )
  .handler(async ({ data }) => {
    const priced = await priceCart(data.items, data.code);
    return {
      lines: priced.lines.map((l) => ({
        id: l.id,
        name: l.name,
        qty: l.qty,
        unitPrice: l.unitPrice,
        lineTotal: l.lineTotal,
      })),
      subtotal: priced.subtotal,
      discount: priced.discount.amount,
      discountLabel: priced.discount.label,
      total: priced.total,
    };
  });

const StartInput = z.object({
  items: Cart,
  code: z.string().max(40).optional(),
  provider: z.enum(["razorpay", "paypal"]),
  contact: z.object({
    name: z.string().trim().min(1).max(100),
    email: z.string().trim().email().max(255),
    phone: z.string().trim().min(6).max(25),
    address: z.string().trim().min(5).max(500),
    notes: z.string().trim().max(500).optional(),
  }),
});

export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => StartInput.parse(input))
  .handler(async ({ data, context }) => {
    const priced = await priceCart(data.items, data.code);
    const orderId = await createPendingOrder({
      userId: context.userId,
      priced,
      contact: data.contact,
      provider: data.provider,
    });
    if (data.provider === "razorpay") {
      const rp = await createRazorpayOrder(orderId, priced.total);
      return { orderId, total: priced.total, provider: "razorpay" as const, razorpay: rp };
    }
    const pp = await createPaypalOrder(orderId, priced.total);
    return { orderId, total: priced.total, provider: "paypal" as const, paypal: pp };
  });

export const confirmRazorpay = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        orderId: z.string().uuid(),
        razorpayOrderId: z.string().min(1),
        razorpayPaymentId: z.string().min(1),
        signature: z.string().min(1),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) =>
    verifyRazorpayCheckout({ ...data, userId: context.userId }),
  );

export const confirmPaypal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ orderId: z.string().uuid(), paypalOrderId: z.string().min(1) }).parse(input),
  )
  .handler(async ({ data, context }) => capturePaypal({ ...data, userId: context.userId }));
