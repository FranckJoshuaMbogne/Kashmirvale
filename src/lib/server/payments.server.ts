import { db, getPaymentSettings, getSecret } from "./db.server";
import { loadCatalog, type PricedItem } from "./catalog.server";

export type CartLine = { id: string; qty: number };
export type OrderLine = PricedItem & { qty: number; lineTotal: number };

// ---------------------------------------------------------------------------
// Totals (always computed here, never trusted from the browser)
// ---------------------------------------------------------------------------

export async function priceCart(cart: CartLine[], code?: string | null) {
  const catalog = await loadCatalog();
  const lines: OrderLine[] = [];
  for (const c of cart) {
    const item = catalog.get(c.id);
    if (!item)
      throw new Error(`"${c.id}" is no longer available. Please remove it from your cart.`);
    const qty = Math.max(1, Math.min(20, Math.floor(c.qty)));
    lines.push({ ...item, qty, lineTotal: item.unitPrice * qty });
  }
  if (!lines.length) throw new Error("Your cart is empty.");
  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
  const discount = code
    ? await discountFor(code, subtotal)
    : { amount: 0, code: null as string | null, label: "" };
  const total = Math.max(0, subtotal - discount.amount);
  if (total < 1) throw new Error("Order total must be at least ₹1.");
  return { lines, subtotal, discount, total };
}

async function discountFor(rawCode: string, subtotal: number) {
  const code = rawCode.trim();
  if (!code) return { amount: 0, code: null, label: "" };
  // Escape LIKE wildcards so "%" or "_" can't match someone else's code.
  const exact = code.replace(/[\\%_]/g, (c) => `\\${c}`);
  const { data } = await db()
    .from("discount_codes")
    .select("*")
    .ilike("code", exact)
    .limit(1)
    .maybeSingle();
  const now = Date.now();
  const d = data as {
    code: string;
    description: string | null;
    percent_off: number | null;
    amount_off: number | null;
    active: boolean;
    starts_at: string | null;
    ends_at: string | null;
    max_uses: number | null;
    used_count: number;
  } | null;
  if (
    !d ||
    !d.active ||
    (d.starts_at && Date.parse(d.starts_at) > now) ||
    (d.ends_at && Date.parse(d.ends_at) < now) ||
    (d.max_uses != null && d.used_count >= d.max_uses)
  ) {
    throw new Error("This discount code isn't valid.");
  }
  let amount = 0;
  if (d.percent_off) amount += Math.round((subtotal * Math.min(100, d.percent_off)) / 100);
  if (d.amount_off) amount += d.amount_off;
  amount = Math.min(amount, subtotal - 1);
  return { amount, code: d.code, label: d.description ?? d.code };
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export async function createPendingOrder(args: {
  userId: string;
  priced: Awaited<ReturnType<typeof priceCart>>;
  contact: { name: string; email: string; phone: string; address: string; notes?: string };
  provider: "razorpay" | "paypal";
}) {
  const { priced, contact } = args;
  const { data: order, error } = await db()
    .from("orders")
    .insert({
      user_id: args.userId,
      items: priced.lines.map((l) => ({ id: l.id, name: l.name, price: l.unitPrice, qty: l.qty })),
      subtotal: priced.subtotal,
      discount: priced.discount.amount,
      discount_code: priced.discount.code,
      total: priced.total,
      currency: "INR",
      status: "pending",
      contact_name: contact.name,
      contact_email: contact.email,
      contact_phone: contact.phone,
      shipping_address: contact.address,
      notes: contact.notes ?? null,
      payment_provider: args.provider,
    })
    .select("id")
    .single();
  if (error || !order)
    throw new Error(`Could not create order: ${error?.message ?? "unknown error"}`);

  const orderId = (order as { id: string }).id;
  await db()
    .from("order_items")
    .insert(
      priced.lines.map((l) => ({
        order_id: orderId,
        user_id: args.userId,
        product_type: l.kind === "shop" ? "shop_item" : l.kind,
        shop_item_id: l.shopItemId ?? null,
        name: l.name,
        unit_price: l.unitPrice,
        quantity: l.qty,
        line_total: l.lineTotal,
      })),
    );
  return orderId;
}

/** Idempotent: only a pending order becomes paid, once. */
export async function markOrderPaid(
  orderId: string,
  provider: string,
  paymentId: string,
  payload: unknown,
  eventId?: string,
) {
  const { data: updated } = await db()
    .from("orders")
    .update({ status: "paid", provider_payment_id: paymentId, paid_at: new Date().toISOString() })
    .eq("id", orderId)
    .in("status", ["pending", "failed"])
    .select("id,discount_code")
    .maybeSingle();

  await db()
    .from("payment_events")
    .insert({
      provider,
      event_id: eventId ?? `${provider}:${paymentId}`,
      event_type: "payment.succeeded",
      order_id: orderId,
      payload: payload as object,
    })
    .then(
      () => undefined,
      () => undefined,
    );

  const code = (updated as { discount_code: string | null } | null)?.discount_code;
  if (updated && code) await db().rpc("use_discount_code", { _code: code });
  return Boolean(updated);
}

// ---------------------------------------------------------------------------
// Razorpay — cards, UPI, netbanking, wallets (INR)
// ---------------------------------------------------------------------------

async function razorpayAuth() {
  const settings = await getPaymentSettings();
  const secret = await getSecret("RAZORPAY_KEY_SECRET");
  if (!settings.razorpay_enabled || !settings.razorpay_key_id || !secret) {
    throw new Error("Card / UPI payments are not configured yet.");
  }
  return { keyId: settings.razorpay_key_id, secret, settings };
}

export async function createRazorpayOrder(orderId: string, amountInr: number) {
  const { keyId, secret, settings } = await razorpayAuth();
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: "Basic " + btoa(`${keyId}:${secret}`),
    },
    body: JSON.stringify({
      amount: amountInr * 100,
      currency: "INR",
      receipt: orderId.slice(0, 40),
      notes: { kashmirvale_order: orderId },
    }),
  });
  const json = (await res.json()) as { id?: string; error?: { description?: string } };
  if (!res.ok || !json.id) throw new Error(`Razorpay: ${json.error?.description ?? res.status}`);
  await db()
    .from("orders")
    .update({ provider_order_id: json.id, charged_amount: amountInr, charged_currency: "INR" })
    .eq("id", orderId);
  return {
    razorpayOrderId: json.id,
    keyId,
    amount: amountInr * 100,
    currency: "INR",
    methods: settings.razorpay_methods,
  };
}

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function verifyRazorpayCheckout(args: {
  orderId: string;
  userId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}) {
  const { secret } = await razorpayAuth();
  const { data: order } = await db()
    .from("orders")
    .select("id,user_id,provider_order_id")
    .eq("id", args.orderId)
    .maybeSingle();
  const o = order as { id: string; user_id: string; provider_order_id: string } | null;
  if (!o || o.user_id !== args.userId || o.provider_order_id !== args.razorpayOrderId)
    throw new Error("Order not found.");
  const expected = await hmacHex(secret, `${args.razorpayOrderId}|${args.razorpayPaymentId}`);
  if (!safeEqual(expected, args.signature)) throw new Error("Payment signature check failed.");
  await markOrderPaid(o.id, "razorpay", args.razorpayPaymentId, {
    razorpay_order_id: args.razorpayOrderId,
  });
  return { ok: true };
}

export async function verifyRazorpayWebhook(rawBody: string, signature: string | null) {
  const secret = await getSecret("RAZORPAY_WEBHOOK_SECRET");
  if (!secret || !signature) return false;
  return safeEqual(await hmacHex(secret, rawBody), signature);
}

// ---------------------------------------------------------------------------
// PayPal — international cards & PayPal balance
// ---------------------------------------------------------------------------

async function paypalContext() {
  const settings = await getPaymentSettings();
  const secret = await getSecret("PAYPAL_CLIENT_SECRET");
  if (!settings.paypal_enabled || !settings.paypal_client_id || !secret)
    throw new Error("PayPal is not configured yet.");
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
  const json = (await res.json()) as { access_token?: string; error_description?: string };
  if (!json.access_token)
    throw new Error(`PayPal login failed: ${json.error_description ?? res.status}`);
  return { base, token: json.access_token, settings };
}

async function inrTo(currency: string, fallback: number) {
  if (currency === "INR") return 1;
  try {
    const res = await fetch(
      `https://api.frankfurter.dev/v1/latest?base=INR&symbols=${encodeURIComponent(currency)}`,
    );
    const json = (await res.json()) as { rates?: Record<string, number> };
    const rate = json.rates?.[currency];
    if (rate && rate > 0) return rate;
  } catch {
    /* fall back below */
  }
  return fallback;
}

export async function createPaypalOrder(orderId: string, amountInr: number) {
  const { base, token, settings } = await paypalContext();
  const currency = settings.paypal_currency || "USD";
  const rate = await inrTo(currency, settings.paypal_fx_fallback);
  const value = (Math.ceil(amountInr * rate * 100) / 100).toFixed(2);
  const res = await fetch(`${base}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "PayPal-Request-Id": orderId,
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: orderId,
          custom_id: orderId,
          description: "KashmirVale order",
          amount: { currency_code: currency, value },
        },
      ],
    }),
  });
  const json = (await res.json()) as { id?: string; message?: string };
  if (!res.ok || !json.id) throw new Error(`PayPal: ${json.message ?? res.status}`);
  await db()
    .from("orders")
    .update({
      provider_order_id: json.id,
      charged_amount: Number(value),
      charged_currency: currency,
    })
    .eq("id", orderId);
  return { paypalOrderId: json.id, currency, value };
}

export async function capturePaypal(args: {
  orderId: string;
  userId: string;
  paypalOrderId: string;
}) {
  const { data: order } = await db()
    .from("orders")
    .select("id,user_id,provider_order_id,charged_amount,charged_currency")
    .eq("id", args.orderId)
    .maybeSingle();
  const o = order as {
    id: string;
    user_id: string;
    provider_order_id: string;
    charged_amount: number;
    charged_currency: string;
  } | null;
  if (!o || o.user_id !== args.userId || o.provider_order_id !== args.paypalOrderId)
    throw new Error("Order not found.");

  const { base, token } = await paypalContext();
  const res = await fetch(
    `${base}/v2/checkout/orders/${encodeURIComponent(args.paypalOrderId)}/capture`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        "PayPal-Request-Id": `capture-${o.id}`,
      },
    },
  );
  const json = (await res.json()) as {
    status?: string;
    message?: string;
    purchase_units?: {
      payments?: {
        captures?: {
          id: string;
          status: string;
          amount: { value: string; currency_code: string };
        }[];
      };
    }[];
  };
  const capture = json.purchase_units?.[0]?.payments?.captures?.[0];
  if (json.status !== "COMPLETED" || !capture || capture.status !== "COMPLETED") {
    await db().from("orders").update({ status: "failed" }).eq("id", o.id).eq("status", "pending");
    throw new Error(`PayPal payment not completed (${json.message ?? json.status ?? res.status}).`);
  }
  if (
    capture.amount.currency_code !== o.charged_currency ||
    Number(capture.amount.value) + 0.001 < Number(o.charged_amount)
  ) {
    throw new Error("PayPal amount mismatch — our team will review this order.");
  }
  await markOrderPaid(o.id, "paypal", capture.id, json);
  return { ok: true };
}
