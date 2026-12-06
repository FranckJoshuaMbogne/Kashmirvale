import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";

const skip = ["/admin", "/super-admin", "/dashboard", "/chat", "/auth", "/reset-password"];

function sessionId() {
  try {
    let id = sessionStorage.getItem("kv_sid");
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem("kv_sid", id);
    }
    return id;
  } catch {
    return "no-storage";
  }
}

function device() {
  const w = window.innerWidth;
  return w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop";
}

/** Records anonymous page views for Admin → Analytics. Fails silently if the table isn't there yet. */
export function PageViewTracker() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  useEffect(() => {
    if (skip.some((p) => pathname.startsWith(p))) return;
    let referrer: string | null = null;
    try {
      referrer = document.referrer ? new URL(document.referrer).hostname : null;
      if (referrer === window.location.hostname) referrer = null;
    } catch {
      referrer = null;
    }
    void supabase
      .from("page_views" as never)
      .insert({
        path: pathname.slice(0, 300),
        referrer,
        session_id: sessionId(),
        device: device(),
      } as never)
      .then(() => undefined);
  }, [pathname]);
  return null;
}
