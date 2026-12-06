import { useServerFn } from "@tanstack/react-start";
import { useLocation } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckCircle2,
  Headset,
  Loader2,
  MessageCircleHeart,
  Plus,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { askAssistant, createChatTicket, type AssistantReply } from "@/lib/assistant.functions";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { whatsappLink } from "@/lib/contact";
import { useContact } from "@/lib/site-content";
import { useCart } from "@/lib/cart";
import { formatINR } from "@/lib/products";
import { useAiSettings, useFeatureFlags } from "@/lib/settings";

type Msg = {
  role: "user" | "assistant";
  text: string;
  extra?: Pick<AssistantReply, "suggestions" | "quickReplies">;
  /** Shown when the assistant hands the conversation to the team. */
  handoff?: { summary: string };
};

const starters = ["Best time to visit Gulmarg?", "Plan a 5-day family trip", "Talk to a person"];

export function AIAssistant() {
  const { data: flags } = useFeatureFlags();
  const { data: ai } = useAiSettings();
  const ask = useServerFn(askAssistant);
  const { addItem } = useCart();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const hidden =
    !flags.ai_assistant ||
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/super-admin") ||
    location.pathname === "/checkout";
  if (hidden) return null;

  async function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    const next: Msg[] = [...messages, { role: "user", text: t }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const res = await ask({
        data: {
          messages: next.slice(-12).map((m) => ({ role: m.role, text: m.text.slice(0, 1500) })),
          page: location.pathname,
        },
      });
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: res.reply,
          extra: { suggestions: res.suggestions, quickReplies: res.quickReplies },
          ...(res.handoff ? { handoff: { summary: res.handoffSummary } } : {}),
        },
      ]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      const friendly = msg.includes("DAILY_LIMIT")
        ? "You've reached today's chat limit — let me connect you with a member of our team instead."
        : "I can't answer that right now — let me connect you with a member of our team. They'll get back to you shortly.";
      setMessages((m) => [
        ...m,
        { role: "assistant", text: friendly, handoff: { summary: t.slice(0, 200) } },
      ]);
    } finally {
      setBusy(false);
    }
  }

  const last = messages[messages.length - 1];

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close travel assistant" : "Open travel assistant"}
        className="fixed bottom-5 right-5 z-50 flex size-14 items-center justify-center rounded-full bg-brand text-white shadow-elegant transition-transform hover:scale-105"
      >
        {open ? <X className="size-6" /> : <MessageCircleHeart className="size-6" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            className="fixed bottom-24 right-4 z-50 flex h-[min(34rem,calc(100vh-8rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl"
            role="dialog"
            aria-label="KashmirVale travel assistant"
          >
            <div className="flex items-center gap-3 border-b border-border bg-brand-deep px-5 py-4 text-white">
              <Sparkles className="size-5 text-saffron" />
              <div>
                <p className="font-display font-bold leading-tight">
                  {ai.assistant_name} · Travel assistant
                </p>
                <p className="text-xs opacity-80">
                  AI assistant · a real person can take over anytime
                </p>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
              {messages.length === 0 && (
                <div className="space-y-3">
                  <p className="rounded-2xl bg-muted p-3 text-foreground">
                    Salaam! I'm {ai.assistant_name}. Ask me anything about travelling in Kashmir,
                    our packages or Kashmiri crafts.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {starters.map((s) => (
                      <button
                        key={s}
                        onClick={() => send(s)}
                        className="rounded-full border border-border px-3 py-1.5 text-xs text-foreground hover:bg-muted"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, i) => (
                <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-2xl p-3 ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
                  >
                    {m.text}
                  </div>
                  {m.extra?.suggestions?.length ? (
                    <div className="mt-2 space-y-2">
                      {m.extra.suggestions.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border p-2"
                        >
                          <div>
                            <p className="text-xs font-semibold text-foreground">{s.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatINR(s.price)} {s.unit ?? ""}
                            </p>
                          </div>
                          <button
                            onClick={() => addItem({ id: s.id, name: s.name, price: s.price })}
                            className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground"
                          >
                            <Plus className="size-3" /> Add
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {m.handoff ? (
                    <HandoffCard
                      summary={m.handoff.summary}
                      transcript={messages.slice(0, i + 1)}
                      page={location.pathname}
                    />
                  ) : null}
                </div>
              ))}

              {busy && (
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> {ai.assistant_name} is typing…
                </p>
              )}
              {!busy && last?.role === "assistant" && last.extra?.quickReplies?.length ? (
                <div className="flex flex-wrap gap-2">
                  {last.extra.quickReplies.map((q) => (
                    <button
                      key={q}
                      onClick={() => send(q)}
                      className="rounded-full border border-border px-3 py-1.5 text-xs text-foreground hover:bg-muted"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              ) : null}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex gap-2 border-t border-border p-3"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={1500}
                placeholder="Ask about Kashmir…"
                aria-label="Message"
                className="flex-1 rounded-full border border-input bg-background px-4 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Send"
                className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-50"
              >
                <Send className="size-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** Collects name + WhatsApp number and raises a ticket for the team (Admin → Chat tickets). */
function HandoffCard({
  summary,
  transcript,
  page,
}: {
  summary: string;
  transcript: Msg[];
  page: string;
}) {
  const { user } = useAuth();
  const { data: contact } = useContact();
  const create = useServerFn(createChatTicket);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [ticket, setTicket] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    setName((n) => n || String(user.user_metadata?.full_name ?? ""));
    void supabase
      .from("profiles")
      .select("full_name,phone")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.full_name) setName((n) => n || data.full_name!);
        if (data?.phone) setPhone((p) => p || data.phone!);
      });
  }, [user]);

  const wa = whatsappLink(
    contact,
    `Hi KashmirVale! ${summary || "I need help with a trip."}${ticket ? ` (ticket ${ticket})` : ""}`,
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const digits = phone.replace(/[^\d+]/g, "");
    if (!name.trim() || digits.replace(/\D/g, "").length < 10) {
      setError("Please add your name and a WhatsApp number.");
      return;
    }
    setBusy(true);
    try {
      const res = await create({
        data: {
          name: name.trim(),
          phone: digits.startsWith("+") ? digits : `+91${digits.slice(-10)}`,
          email: user?.email ?? "",
          summary,
          transcript: transcript
            .slice(-12)
            .map((m) => ({ role: m.role, text: m.text.slice(0, 1500) })),
          page,
        },
      });
      setTicket(res.ticket);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (ticket) {
    return (
      <div className="mt-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-foreground">
        <p className="flex items-center gap-1.5 font-semibold">
          <CheckCircle2 className="size-4 text-emerald-600" /> Request #{ticket} sent to our team
        </p>
        <p className="mt-1 text-muted-foreground">
          Someone will contact you on WhatsApp shortly. You can keep chatting with me meanwhile.
        </p>
        {wa && (
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-whatsapp mt-2 px-3 py-1.5 text-xs"
          >
            Message us now on WhatsApp
          </a>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="mt-2 space-y-2 rounded-2xl border border-brand/30 bg-brand-soft p-3"
    >
      <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
        <Headset className="size-4 text-brand" /> Connect me with the team
      </p>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={100}
        placeholder="Your name"
        aria-label="Your name"
        className="w-full rounded-full border border-input bg-background px-3 py-1.5 text-xs text-foreground"
      />
      <input
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        maxLength={20}
        inputMode="tel"
        placeholder="WhatsApp number (+91…)"
        aria-label="WhatsApp number"
        className="w-full rounded-full border border-input bg-background px-3 py-1.5 text-xs text-foreground"
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="btn-brand w-full px-3 py-1.5 text-xs disabled:opacity-60"
      >
        {busy ? "Sending…" : "Send to the team"}
      </button>
    </form>
  );
}
