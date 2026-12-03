import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  ShoppingBag,
  Smartphone,
  Tag,
  Wallet,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast, Toaster } from "sonner";

import { Navbar } from "@/components/Navbar";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { formatINR } from "@/lib/products";
import { useFeatureFlags, usePaymentSettings } from "@/lib/settings";
import { confirmPaypal, confirmRazorpay, quoteCart, startCheckout } from "@/lib/payments.functions";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — KashmirVale" },
      {
        name: "description",
        content: "Securely complete your KashmirVale order with cards, UPI or PayPal.",
      },
      { property: "og:title", content: "Secure Checkout | KashmirVale" },
      { property: "og:type", content: "website" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Checkout,
});

type Quote = Awaited<ReturnType<typeof quoteCart>>;
type Contact = { name: string; email: string; phone: string; address: string; notes: string };

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (ev: string, cb: (r: unknown) => void) => void;
    };
    paypal?: {
      Buttons: (opts: Record<string, unknown>) => {
        render: (el: HTMLElement) => Promise<void>;
        close?: () => void;
      };
    };
  }
}

function loadScript(src: string, id: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(id) as HTMLScriptElement | null;
    if (existing) {
      if (existing.dataset.loaded) resolve();
      else existing.addEventListener("load", () => resolve());
      return;
    }
    const s = document.createElement("script");
    s.id = id;
    s.src = src;
    s.async = true;
    s.onload = () => {
      s.dataset.loaded = "1";
      resolve();
    };
    s.onerror = () => reject(new Error(`Could not load ${src}`));
    document.body.appendChild(s);
  });
}

function Checkout() {
  const { items, clear } = useCart();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { data: pay, isLoading: payLoading } = usePaymentSettings();
  const { data: flags } = useFeatureFlags();

  const quoteFn = useServerFn(quoteCart);
  const startFn = useServerFn(startCheckout);
  const confirmRpFn = useServerFn(confirmRazorpay);
  const confirmPpFn = useServerFn(confirmPaypal);

  const [contact, setContact] = useState<Contact>({
    name: "",
    email: "",
    phone: "",
    address: "",
    notes: "",
  });
  const [code, setCode] = useState("");
  const [appliedCode, setAppliedCode] = useState<string | undefined>();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [method, setMethod] = useState<"razorpay" | "paypal" | null>(null);
  const [status, setStatus] = useState<"idle" | "paying" | "done">("idle");
  const [paidOrderId, setPaidOrderId] = useState<string | null>(null);
  const paypalRef = useRef<HTMLDivElement>(null);

  const cartLines = useMemo(() => items.map((i) => ({ id: i.id, qty: i.qty })), [items]);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", search: { redirect: "/checkout" } });
    if (user?.email)
      setContact((c) =>
        c.email
          ? c
          : {
              ...c,
              email: user.email ?? "",
              name: (user.user_metadata?.full_name as string) ?? c.name,
            },
      );
  }, [user, loading, navigate]);

  // Authoritative totals come from the server.
  useEffect(() => {
    if (!user || cartLines.length === 0) return;
    let cancelled = false;
    quoteFn({ data: { items: cartLines, code: appliedCode } })
      .then((q) => {
        if (!cancelled) {
          setQuote(q);
          setQuoteError(null);
        }
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const msg = e instanceof Error ? e.message : "Could not price your cart.";
        if (appliedCode) {
          toast.error(msg);
          setAppliedCode(undefined);
        } else setQuoteError(msg);
      });
    return () => {
      cancelled = true;
    };
  }, [user, cartLines, appliedCode, quoteFn]);

  const methods = useMemo(() => {
    const list: { id: "razorpay" | "paypal"; label: string; sub: string }[] = [];
    if (pay.razorpay_enabled && pay.razorpay_key_id) {
      const parts = [
        pay.razorpay_methods.card && "Cards",
        pay.razorpay_methods.upi && "UPI",
        pay.razorpay_methods.netbanking && "Netbanking",
        pay.razorpay_methods.wallet && "Wallets",
      ].filter(Boolean);
      list.push({
        id: "razorpay",
        label: "Credit / debit card & UPI",
        sub: `${parts.join(" · ")} — secured by Razorpay`,
      });
    }
    if (pay.paypal_enabled && pay.paypal_client_id)
      list.push({
        id: "paypal",
        label: "PayPal",
        sub: `PayPal balance or international cards (charged in ${pay.paypal_currency})`,
      });
    return list;
  }, [pay]);

  useEffect(() => {
    if (!method && methods.length) setMethod(methods[0].id);
  }, [methods, method]);

  const contactValid =
    contact.name.trim().length > 0 &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact.email.trim()) &&
    contact.phone.replace(/\D/g, "").length >= 6 &&
    contact.address.trim().length >= 5;

  const payload = useCallback(
    (provider: "razorpay" | "paypal") => ({
      items: cartLines,
      code: appliedCode,
      provider,
      contact: {
        name: contact.name,
        email: contact.email,
        phone: contact.phone,
        address: contact.address,
        notes: contact.notes || undefined,
      },
    }),
    [cartLines, appliedCode, contact],
  );

  const finish = useCallback(
    (orderId: string) => {
      setPaidOrderId(orderId);
      setStatus("done");
      clear();
    },
    [clear],
  );

  async function payWithRazorpay() {
    if (!contactValid) return toast.error("Please complete your contact and delivery details.");
    setStatus("paying");
    try {
      await loadScript("https://checkout.razorpay.com/v1/checkout.js", "razorpay-js");
      const res = await startFn({ data: payload("razorpay") });
      if (res.provider !== "razorpay" || !window.Razorpay)
        throw new Error("Payment window unavailable.");
      const rp = res.razorpay;
      const checkout = new window.Razorpay({
        key: rp.keyId,
        amount: rp.amount,
        currency: rp.currency,
        order_id: rp.razorpayOrderId,
        name: "KashmirVale",
        description: `Order ${res.orderId.slice(0, 8)}`,
        prefill: { name: contact.name, email: contact.email, contact: contact.phone },
        notes: { kashmirvale_order: res.orderId },
        theme: { color: "#1f4f5f" },
        config: {
          display: {
            hide: [
              !rp.methods.card && { method: "card" },
              !rp.methods.upi && { method: "upi" },
              !rp.methods.netbanking && { method: "netbanking" },
              !rp.methods.wallet && { method: "wallet" },
            ].filter(Boolean),
          },
        },
        handler: async (r: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await confirmRpFn({
              data: {
                orderId: res.orderId,
                razorpayOrderId: r.razorpay_order_id,
                razorpayPaymentId: r.razorpay_payment_id,
                signature: r.razorpay_signature,
              },
            });
            finish(res.orderId);
          } catch (e) {
            setStatus("idle");
            toast.error(
              e instanceof Error
                ? e.message
                : "We couldn't confirm the payment. If you were charged, our team will reconcile it.",
            );
          }
        },
        modal: { ondismiss: () => setStatus("idle") },
      });
      checkout.on("payment.failed", () => {
        setStatus("idle");
        toast.error("Payment failed — no money was taken. Please try again or use another method.");
      });
      checkout.open();
    } catch (e) {
      setStatus("idle");
      toast.error(e instanceof Error ? e.message : "Could not start payment.");
    }
  }

  // PayPal Smart Buttons (rendered only when PayPal is the chosen method).
  const contactRef = useRef({ contactValid, payload });
  contactRef.current = { contactValid, payload };
  useEffect(() => {
    if (
      method !== "paypal" ||
      !paypalRef.current ||
      !pay.paypal_client_id ||
      status === "done" ||
      items.length === 0
    )
      return;
    let buttons: { close?: () => void } | null = null;
    let cancelled = false;
    let currentOrderId = "";
    const container = paypalRef.current;
    loadScript(
      `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(pay.paypal_client_id)}&currency=${encodeURIComponent(pay.paypal_currency)}&intent=capture&components=buttons`,
      `paypal-js-${pay.paypal_currency}`,
    )
      .then(() => {
        if (cancelled || !window.paypal) return;
        container.innerHTML = "";
        const b = window.paypal.Buttons({
          style: { layout: "vertical", shape: "pill", label: "pay" },
          onClick: (_d: unknown, actions: { resolve: () => void; reject: () => void }) => {
            if (!contactRef.current.contactValid) {
              toast.error("Please complete your contact and delivery details first.");
              return actions.reject();
            }
            return actions.resolve();
          },
          createOrder: async () => {
            const res = await startFn({ data: contactRef.current.payload("paypal") });
            if (res.provider !== "paypal") throw new Error("PayPal unavailable");
            currentOrderId = res.orderId;
            return res.paypal.paypalOrderId;
          },
          onApprove: async (d: { orderID: string }) => {
            setStatus("paying");
            try {
              await confirmPpFn({ data: { orderId: currentOrderId, paypalOrderId: d.orderID } });
              finish(currentOrderId);
            } catch (e) {
              setStatus("idle");
              toast.error(
                e instanceof Error ? e.message : "PayPal payment could not be completed.",
              );
            }
          },
          onError: (err: unknown) => {
            setStatus("idle");
            toast.error(err instanceof Error ? err.message : "PayPal error — please try again.");
          },
        });
        buttons = b;
        return b.render(container);
      })
      .catch(() => toast.error("Could not load PayPal. Check your connection or use card/UPI."));
    return () => {
      cancelled = true;
      buttons?.close?.();
    };
  }, [
    method,
    pay.paypal_client_id,
    pay.paypal_currency,
    status,
    items.length,
    startFn,
    confirmPpFn,
    finish,
  ]);

  return (
    <main className="min-h-screen overflow-x-hidden bg-muted/30">
      <Navbar solid />
      <Toaster position="top-center" richColors />

      <section className="mx-auto max-w-5xl px-6 pb-24 pt-32">
        {status === "done" ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto max-w-lg rounded-3xl border border-border bg-card p-10 text-center shadow-soft"
          >
            <CheckCircle2 className="mx-auto size-16 text-primary" />
            <h1 className="mt-4 font-display text-3xl font-bold">Payment received</h1>
            <p className="mt-3 text-muted-foreground">
              Thank you! Your order{" "}
              <span className="font-mono text-foreground">#{paidOrderId?.slice(0, 8)}</span> is
              confirmed. Our team will contact you on {contact.phone || "your phone"} to arrange
              delivery and trip details.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                to="/dashboard"
                className="inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground"
              >
                View my orders
              </Link>
              <Link
                to="/shop"
                className="inline-flex rounded-full border border-border px-6 py-3 font-semibold text-foreground"
              >
                Continue shopping
              </Link>
            </div>
          </motion.div>
        ) : items.length === 0 ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-border bg-card p-10 text-center shadow-soft">
            <ShoppingBag className="mx-auto size-12 text-muted-foreground/40" />
            <h1 className="mt-4 font-display text-2xl font-bold">Your cart is empty</h1>
            <p className="mt-2 text-muted-foreground">
              Add a trip, an experience or some souvenirs first.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground"
            >
              Go to shop
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <h1 className="font-display text-3xl font-bold">Checkout</h1>
              <div className="mt-6 space-y-5">
                <Group title="Contact & delivery">
                  <Input
                    label="Full name"
                    autoComplete="name"
                    value={contact.name}
                    onChange={(v) => setContact({ ...contact, name: v })}
                  />
                  <Input
                    label="Email"
                    type="email"
                    autoComplete="email"
                    value={contact.email}
                    onChange={(v) => setContact({ ...contact, email: v })}
                  />
                  <Input
                    label="Phone (WhatsApp preferred)"
                    type="tel"
                    autoComplete="tel"
                    value={contact.phone}
                    onChange={(v) => setContact({ ...contact, phone: v })}
                  />
                  <Input
                    label="Delivery address (or hotel in Kashmir)"
                    autoComplete="street-address"
                    value={contact.address}
                    onChange={(v) => setContact({ ...contact, address: v })}
                  />
                  <Input
                    label="Notes — travel dates, sizes, gift message (optional)"
                    value={contact.notes}
                    onChange={(v) => setContact({ ...contact, notes: v })}
                  />
                </Group>

                <Group title="Payment method">
                  {payLoading ? (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="size-4 animate-spin" /> Loading payment options…
                    </p>
                  ) : methods.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Online payment is being set up. Please send us an enquiry from the home page
                      and we'll share a payment link.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {methods.map((m) => (
                        <label
                          key={m.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${method === m.id ? "border-primary bg-primary/5" : "border-border"}`}
                        >
                          <input
                            type="radio"
                            name="method"
                            className="mt-1"
                            checked={method === m.id}
                            onChange={() => setMethod(m.id)}
                          />
                          <span>
                            <span className="flex items-center gap-2 font-semibold">
                              {m.id === "razorpay" ? (
                                <>
                                  <CreditCard className="size-4" />
                                  <Smartphone className="size-4" />
                                </>
                              ) : (
                                <Wallet className="size-4" />
                              )}
                              {m.label}
                            </span>
                            <span className="block text-xs text-muted-foreground">{m.sub}</span>
                          </span>
                        </label>
                      ))}
                      {pay.mode === "test" && (
                        <p className="rounded-lg bg-amber-100 px-3 py-2 text-xs text-amber-900">
                          Test mode — no real money will be charged.
                        </p>
                      )}
                    </div>
                  )}
                </Group>

                {method === "razorpay" && (
                  <button
                    onClick={payWithRazorpay}
                    disabled={status === "paying" || !quote}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[oklch(0.82_0.13_80)] to-[oklch(0.72_0.14_55)] px-6 py-4 font-semibold text-gold-foreground shadow-glow transition-transform hover:scale-[1.02] disabled:opacity-70"
                  >
                    {status === "paying" ? (
                      <>
                        <Loader2 className="size-5 animate-spin" /> Processing…
                      </>
                    ) : (
                      <>
                        <Lock className="size-4" /> Pay {quote ? formatINR(quote.total) : ""}
                      </>
                    )}
                  </button>
                )}
                {method === "paypal" && <div ref={paypalRef} className="min-h-[3rem]" />}
                <p className="text-center text-xs text-muted-foreground">
                  Card and UPI details are entered on Razorpay's or PayPal's secure page —
                  KashmirVale never sees or stores them.
                </p>
              </div>
            </div>

            <aside className="h-fit rounded-3xl border border-border bg-card p-6 shadow-soft">
              <h2 className="font-display text-lg font-bold">Order summary</h2>
              <div className="mt-5 space-y-4">
                {items.map((item) => {
                  const line = quote?.lines.find((l) => l.id === item.id);
                  return (
                    <div key={item.id} className="flex items-center gap-3">
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.name}
                          width={56}
                          height={56}
                          loading="lazy"
                          className="size-14 shrink-0 rounded-lg object-cover"
                        />
                      )}
                      <div className="flex-1">
                        <p className="text-sm font-semibold leading-snug">
                          {line?.name ?? item.name}
                        </p>
                        <p className="text-xs text-muted-foreground">Qty {item.qty}</p>
                      </div>
                      <span className="text-sm font-semibold">
                        {formatINR(line?.lineTotal ?? item.price * item.qty)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {flags.discount_codes && (
                <form
                  className="mt-5 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setAppliedCode(code.trim() || undefined);
                  }}
                >
                  <div className="relative flex-1">
                    <Tag className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="Discount code"
                      aria-label="Discount code"
                      className="w-full rounded-full border border-input bg-background py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-full border border-border px-4 text-sm font-semibold"
                  >
                    Apply
                  </button>
                </form>
              )}

              <div className="mt-5 space-y-2 border-t border-border pt-5 text-sm">
                {quoteError && (
                  <p className="rounded-lg bg-destructive/10 p-2 text-xs text-destructive">
                    {quoteError}
                  </p>
                )}
                <Row label="Subtotal" value={quote ? formatINR(quote.subtotal) : "…"} />
                {quote && quote.discount > 0 && (
                  <Row
                    label={`Discount (${quote.discountLabel})`}
                    value={`− ${formatINR(quote.discount)}`}
                  />
                )}
                <Row label="Shipping" value="Free" />
                <div className="flex justify-between pt-2 font-display text-lg font-bold text-foreground">
                  <span>Total</span>
                  <span>{quote ? formatINR(quote.total) : "…"}</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-muted-foreground">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
      <p className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-input bg-background px-4 py-3 text-foreground outline-none focus:ring-2 focus:ring-ring"
      />
    </label>
  );
}
