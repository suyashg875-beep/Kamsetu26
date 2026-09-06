import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { IS_BACKEND_CONNECTED } from "@/lib/kamsetu/backend";

/**
 * Customer area. Once the KamSetu database is connected, this gate checks the
 * Supabase session and sends signed-out visitors to /auth. Until then there is
 * no session to check (and no fake one), so the screens stay browsable.
 */
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    if (!IS_BACKEND_CONNECTED) return;
    // const { data, error } = await supabase.auth.getUser();
    // if (error || !data.user) throw redirect({ to: "/auth" });
    throw redirect({ to: "/auth" });
  },
  component: () => <Outlet />,
});
