import { createFileRoute, redirect } from "@tanstack/react-router";

// The super-admin tools now live inside the unified admin portal.
export const Route = createFileRoute("/_authenticated/super-admin")({
  beforeLoad: () => {
    throw redirect({ to: "/admin", search: { tab: "payments" } });
  },
});
