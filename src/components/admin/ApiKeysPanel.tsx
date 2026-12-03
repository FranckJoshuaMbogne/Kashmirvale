import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { CheckCircle2, CircleDashed, KeyRound, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteSecret, listSecrets, saveSecret, testIntegration } from "@/lib/admin.functions";
import { saveConfig } from "@/lib/site-content";
import { secretDefs, useAiSettings, type AiSettings, type SecretKey } from "@/lib/settings";
import { Panel, SaveButton, TextField } from "./ui";

export function ApiKeysPanel() {
  const list = useServerFn(listSecrets);
  const save = useServerFn(saveSecret);
  const del = useServerFn(deleteSecret);
  const q = useQuery({ queryKey: ["admin-secrets"], queryFn: () => list() });
  const [drafts, setDrafts] = useState<Partial<Record<SecretKey, string>>>({});

  async function store(key: SecretKey) {
    const value = drafts[key]?.trim();
    if (!value) return;
    try {
      await save({ data: { key, value } });
      setDrafts((d) => ({ ...d, [key]: "" }));
      toast.success("Key saved securely");
      q.refetch();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    }
  }

  async function remove(key: SecretKey) {
    if (!confirm("Remove this key? Features that need it will stop working.")) return;
    await del({ data: { key } });
    q.refetch();
  }

  const groups = [...new Set(secretDefs.map((d) => d.group))];

  return (
    <div className="grid gap-6">
      <Panel
        title="API keys & secrets"
        description="Stored server-side only. Once saved, a key is never shown again in full — paste a new value to replace it. Only super admins can see this page."
      >
        <div className="space-y-6">
          {groups.map((g) => (
            <div key={g}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {g}
              </p>
              <div className="space-y-3">
                {secretDefs
                  .filter((d) => d.group === g)
                  .map((def) => {
                    const st = q.data?.find((s) => s.key === def.key);
                    return (
                      <div key={def.key} className="rounded-xl border border-border p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="flex items-center gap-2 text-sm font-semibold">
                            <KeyRound className="size-4 text-gold" /> {def.label}
                          </p>
                          <span className="flex items-center gap-2 text-xs">
                            {st?.set ? (
                              <span className="flex items-center gap-1 text-emerald-700">
                                <CheckCircle2 className="size-4" /> {st.preview}
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-muted-foreground">
                                <CircleDashed className="size-4" /> Not set
                              </span>
                            )}
                            {st?.source === "admin" && (
                              <button
                                onClick={() => remove(def.key)}
                                aria-label={`Remove ${def.label}`}
                                className="rounded-lg p-1 text-destructive hover:bg-destructive/10"
                              >
                                <Trash2 className="size-4" />
                              </button>
                            )}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{def.help}</p>
                        <div className="mt-3 flex gap-2">
                          <input
                            type="password"
                            autoComplete="off"
                            value={drafts[def.key] ?? ""}
                            onChange={(e) =>
                              setDrafts((d) => ({ ...d, [def.key]: e.target.value }))
                            }
                            placeholder={st?.set ? "Paste a new value to replace" : "Paste key"}
                            className="flex-1 rounded-xl border border-input bg-background px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-ring"
                          />
                          <button
                            onClick={() => store(def.key)}
                            disabled={!drafts[def.key]?.trim()}
                            className="rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </Panel>
      <AiSettingsPanel />
    </div>
  );
}

function AiSettingsPanel() {
  const { data, isLoading } = useAiSettings();
  const qc = useQueryClient();
  const test = useServerFn(testIntegration);
  const [s, setS] = useState<AiSettings>(data);
  const [busy, setBusy] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (!isLoading) setS(data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading]);

  async function saveAi() {
    setBusy(true);
    try {
      await saveConfig("ai_settings", s);
      await qc.invalidateQueries({ queryKey: ["site_config", "ai_settings"] });
      toast.success("AI settings saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function runTest() {
    setTesting(true);
    const r = await test({ data: { target: "gemini" } });
    setTesting(false);
    if ("models" in r && r.models) setModels(r.models);
    (r.ok ? toast.success : toast.error)(r.message);
  }

  return (
    <Panel
      title="AI assistant & planner (Google Gemini)"
      description="Uses the free Gemini API. Get a key at aistudio.google.com → Get API key, save it above, then press Test. Free-tier requests may be used by Google to improve its products — don't paste personal data into prompts."
      actions={
        <div className="flex gap-2">
          <button
            onClick={runTest}
            disabled={testing}
            className="rounded-full border border-border px-4 py-2 text-sm font-semibold"
          >
            {testing ? "Testing…" : "Test Gemini"}
          </button>
          <SaveButton onClick={saveAi} busy={busy} />
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Provider</span>
          <select
            value={s.provider}
            onChange={(e) => setS({ ...s, provider: e.target.value as AiSettings["provider"] })}
            className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="gemini">Google Gemini (your free API key)</option>
            <option value="lovable">Lovable AI gateway (uses Lovable credits)</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Gemini model</span>
          <input
            list="gemini-models"
            value={s.model}
            onChange={(e) => setS({ ...s, model: e.target.value.trim() })}
            className="w-full rounded-xl border border-input bg-background px-3 py-2 font-mono text-sm"
          />
          <datalist id="gemini-models">
            {models.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
          <span className="mt-1 block text-xs text-muted-foreground">
            “gemini-flash-latest” always points to Google's current Flash model. Press Test to list
            models your key can use.
          </span>
        </label>
        <TextField
          label="Assistant name"
          value={s.assistant_name}
          onChange={(v) => setS({ ...s, assistant_name: v })}
        />
        <TextField
          label="Itineraries per user per day"
          type="number"
          value={s.planner_daily_limit}
          onChange={(v) => setS({ ...s, planner_daily_limit: Math.max(0, Number(v) || 0) })}
        />
        <TextField
          label="Assistant messages per signed-in user per day"
          type="number"
          value={s.assistant_daily_limit_user}
          onChange={(v) => setS({ ...s, assistant_daily_limit_user: Math.max(0, Number(v) || 0) })}
        />
        <TextField
          label="Assistant messages per guest per day"
          type="number"
          value={s.assistant_daily_limit_guest}
          onChange={(v) => setS({ ...s, assistant_daily_limit_guest: Math.max(0, Number(v) || 0) })}
        />
      </div>
    </Panel>
  );
}
