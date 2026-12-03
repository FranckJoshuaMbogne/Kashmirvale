import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { testIntegration } from "@/lib/admin.functions";
import { saveConfig } from "@/lib/site-content";
import { usePaymentSettings, type PaymentSettings } from "@/lib/settings";
import { Panel, SaveButton, TextField, Toggle } from "./ui";

export function PaymentsPanel() {
  const { data, isLoading } = usePaymentSettings();
  const qc = useQueryClient();
  const test = useServerFn(testIntegration);
  const [s, setS] = useState<PaymentSettings>(data);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading) setS(data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading]);

  async function save() {
    if (s.razorpay_enabled && !s.razorpay_key_id.startsWith("rzp_"))
      return toast.error("The Razorpay Key ID starts with rzp_test_ or rzp_live_.");
    if (s.mode === "live" && s.razorpay_enabled && s.razorpay_key_id.startsWith("rzp_test_"))
      return toast.error("Live mode needs a rzp_live_ key.");
    setBusy(true);
    try {
      await saveConfig("payment_settings", s);
      await qc.invalidateQueries({ queryKey: ["site_config", "payment_settings"] });
      toast.success("Payment settings saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function runTest(target: "razorpay" | "paypal") {
    setTesting(target);
    const r = await test({ data: { target } });
    setTesting(null);
    (r.ok ? toast.success : toast.error)(r.message);
  }

  const methods = s.razorpay_methods;

  return (
    <div className="grid gap-6">
      <Panel
        title="Payment mode"
        description="Use Test mode with test keys while you try the checkout. Switch to Live only after both providers are tested with live keys."
        actions={<SaveButton onClick={save} busy={busy} />}
      >
        <div className="flex gap-2">
          {(["test", "live"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setS({ ...s, mode: m })}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${s.mode === m ? (m === "live" ? "bg-emerald-600 text-white" : "bg-amber-500 text-white") : "border border-border"}`}
            >
              {m === "test" ? "Test / sandbox" : "Live payments"}
            </button>
          ))}
        </div>
      </Panel>

      <Panel
        title="Credit / debit cards & UPI — Razorpay"
        description="Accepts Visa, Mastercard, RuPay, Amex, UPI (GPay, PhonePe, Paytm, BHIM), netbanking and wallets in INR. Create keys at dashboard.razorpay.com → Account & Settings → API Keys."
        actions={
          <button
            onClick={() => runTest("razorpay")}
            disabled={testing === "razorpay"}
            className="rounded-full border border-border px-4 py-2 text-sm font-semibold"
          >
            {testing === "razorpay" ? "Testing…" : "Test connection"}
          </button>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Toggle
            label="Enable cards & UPI at checkout"
            checked={s.razorpay_enabled}
            onChange={(v) => setS({ ...s, razorpay_enabled: v })}
          />
          <TextField
            label="Key ID (public)"
            value={s.razorpay_key_id}
            placeholder="rzp_test_…"
            onChange={(v) => setS({ ...s, razorpay_key_id: v.trim() })}
            help="The Key Secret goes in API keys & AI — never here."
          />
        </div>
        <p className="mb-2 mt-5 text-sm font-semibold">Methods shown to customers</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(methods) as (keyof typeof methods)[]).map((k) => (
            <Toggle
              key={k}
              label={
                {
                  card: "Credit/debit cards",
                  upi: "UPI",
                  netbanking: "Netbanking",
                  wallet: "Wallets",
                }[k]
              }
              checked={methods[k]}
              onChange={(v) => setS({ ...s, razorpay_methods: { ...methods, [k]: v } })}
            />
          ))}
        </div>
        <div className="mt-5 rounded-xl bg-muted p-4 text-xs text-muted-foreground">
          <p className="font-semibold text-foreground">Webhook (recommended)</p>
          <p className="mt-1">
            In Razorpay → Webhooks, add{" "}
            <code className="rounded bg-background px-1">
              {typeof window !== "undefined" ? window.location.origin : ""}
              /api/public/razorpay-webhook
            </code>{" "}
            with events <code>payment.captured</code>, <code>order.paid</code>,{" "}
            <code>payment.failed</code>, and save the same secret under API keys → Razorpay Webhook
            Secret. Orders are then marked paid even if a customer closes the tab.
          </p>
        </div>
      </Panel>

      <Panel
        title="PayPal"
        description="For international travellers paying with PayPal or foreign cards. Create an app at developer.paypal.com → Apps & Credentials (Sandbox for test, Live for live)."
        actions={
          <button
            onClick={() => runTest("paypal")}
            disabled={testing === "paypal"}
            className="rounded-full border border-border px-4 py-2 text-sm font-semibold"
          >
            {testing === "paypal" ? "Testing…" : "Test connection"}
          </button>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Toggle
            label="Enable PayPal at checkout"
            checked={s.paypal_enabled}
            onChange={(v) => setS({ ...s, paypal_enabled: v })}
          />
          <TextField
            label="Client ID (public)"
            value={s.paypal_client_id}
            onChange={(v) => setS({ ...s, paypal_client_id: v.trim() })}
            help="The Client Secret goes in API keys & AI."
          />
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Charge currency</span>
            <select
              value={s.paypal_currency}
              onChange={(e) => setS({ ...s, paypal_currency: e.target.value })}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              {["USD", "EUR", "GBP", "AUD", "CAD", "SGD", "AED", "INR"].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-xs text-muted-foreground">
              Prices are converted from INR at the live rate (Frankfurter). INR works only between
              Indian PayPal accounts.
            </span>
          </label>
          <TextField
            label="Fallback rate (1 INR = ? charge currency)"
            type="number"
            value={s.paypal_fx_fallback}
            onChange={(v) => setS({ ...s, paypal_fx_fallback: Number(v) || 0 })}
            help="Used only if the live rate service is down."
          />
        </div>
      </Panel>
    </div>
  );
}
