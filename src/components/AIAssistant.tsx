import { useServerFn } from "@tanstack/react-start";
import { useLocation } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { Loader2, MessageCircleHeart, Plus, Send, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { askAssistant, type AssistantReply } from "@/lib/assistant.functions";
import { useCart } from "@/lib/cart";
import { formatINR } from "@/lib/products";
import { useAiSettings, useFeatureFlags } from "@/lib/settings";

type Msg = {
  role: "user" | "assistant";
  text: string;
  extra?: Pick<AssistantReply, "suggestions" | "quickReplies">;
};

const starters = [
  "Best time to visit Gulmarg?",
  "Plan a 5-day family trip",
  "Is the Pashmina authentic?",
];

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
        },
      ]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      const friendly = msg.includes("DAILY_LIMIT")
        ? "You've reached today's chat limit. Sign in for more, or send us an enquiry and our team will reply."
        : msg.includes("AI_NOT_CONFIGURED") || msg.includes("offline")
          ? "I'm not available right now — please use the enquiry form and our team will help you."
          : "Sorry, something went wrong. Please try again in a moment.";
      setMessages((m) => [...m, { role: "assistant", text: friendly }]);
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
        className="fixed bottom-5 right-5 z-50 flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-[oklch(0.82_0.13_80)] to-[oklch(0.72_0.14_55)] text-gold-foreground shadow-glow transition-transform hover:scale-105"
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
            <div className="flex items-center gap-3 border-b border-border bg-primary px-5 py-4 text-primary-foreground">
              <Sparkles className="size-5 text-gold" />
              <div>
                <p className="font-display font-bold leading-tight">
                  {ai.assistant_name} · Travel assistant
                </p>
                <p className="text-xs opacity-80">
                  Kashmir trips, seasons & crafts — powered by Google Gemini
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
