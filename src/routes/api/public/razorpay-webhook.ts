import { createFileRoute } from "@tanstack/react-router";

// Razorpay → KashmirVale webhook. Configure in Razorpay Dashboard → Webhooks:
//   URL:    https://<your-domain>/api/public/razorpay-webhook
//   Events: payment.captured, order.paid, payment.failed
//   Secret: same value saved in Admin → API keys → Razorpay Webhook Secret
// This is a safety net: it marks orders paid even if the customer closes the tab
// before the browser confirmation reaches us. Unsigned requests are rejected.
export const Route = createFileRoute("/api/public/razorpay-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { verifyRazorpayWebhook, markOrderPaid } =
          await import("@/lib/server/payments.server");
        const { db } = await import("@/lib/server/db.server");

        const raw = await request.text();
        const ok = await verifyRazorpayWebhook(raw, request.headers.get("x-razorpay-signature"));
        if (!ok) return new Response("invalid signature", { status: 401 });

        const event = JSON.parse(raw) as {
          event: string;
          payload?: {
            payment?: { entity?: { id: string; order_id: string; notes?: Record<string, string> } };
            order?: { entity?: { id: string; notes?: Record<string, string> } };
          };
        };
        const eventId = request.headers.get("x-razorpay-event-id") ?? undefined;
        const payment = event.payload?.payment?.entity;
        const rpOrderId = payment?.order_id ?? event.payload?.order?.entity?.id;
        if (!rpOrderId) return Response.json({ ignored: true });

        const { data: order } = await db()
          .from("orders")
          .select("id")
          .eq("payment_provider", "razorpay")
          .eq("provider_order_id", rpOrderId)
          .maybeSingle();
        const orderId = (order as { id: string } | null)?.id;
        if (!orderId) return Response.json({ ignored: true });

        if ((event.event === "payment.captured" || event.event === "order.paid") && payment?.id) {
          await markOrderPaid(orderId, "razorpay", payment.id, event, eventId);
        } else if (event.event === "payment.failed") {
          await db()
            .from("orders")
            .update({ status: "failed" })
            .eq("id", orderId)
            .eq("status", "pending");
          await db()
            .from("payment_events")
            .insert({
              provider: "razorpay",
              event_id: eventId ?? null,
              event_type: event.event,
              order_id: orderId,
              payload: event,
            });
        }
        return Response.json({ ok: true });
      },
    },
  },
});
