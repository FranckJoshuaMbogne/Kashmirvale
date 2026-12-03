import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { saveConfig } from "@/lib/site-content";
import { featureLabels, useFeatureFlags, type FeatureFlags } from "@/lib/settings";
import { Panel, SaveButton, Toggle } from "./ui";

export function FeaturesPanel() {
  const { data, isLoading } = useFeatureFlags();
  const qc = useQueryClient();
  const [f, setF] = useState<FeatureFlags>(data);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isLoading) setF(data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading]);

  async function save() {
    setBusy(true);
    try {
      await saveConfig("feature_flags", f);
      await qc.invalidateQueries({ queryKey: ["site_config", "feature_flags"] });
      toast.success("Features updated — live on the site within a minute");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel
      title="Site features"
      description="Switch whole features on or off without touching code."
      actions={<SaveButton onClick={save} busy={busy} />}
    >
      <div className="grid gap-3 md:grid-cols-2">
        {(Object.keys(featureLabels) as (keyof FeatureFlags)[]).map((k) => (
          <Toggle
            key={k}
            label={featureLabels[k].label}
            help={featureLabels[k].help}
            checked={f[k]}
            onChange={(v) => setF({ ...f, [k]: v })}
          />
        ))}
      </div>
    </Panel>
  );
}
