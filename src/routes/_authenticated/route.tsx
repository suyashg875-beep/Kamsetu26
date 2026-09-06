import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { supabase } from "@/lib/supabase";
import { IS_BACKEND_CONNECTED } from "@/lib/kamsetu/backend";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,

  beforeLoad: async () => {
    if (!IS_BACKEND_CONNECTED) return;

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      throw redirect({ to: "/auth" });
    }
  },

  component: () => <Outlet />,
});