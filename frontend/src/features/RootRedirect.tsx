"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { homeFor } from "@/lib/roles";

export function RootRedirect() {
  const { state } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (state.status === "authenticated") router.replace(homeFor(state.user.role));
    else if (state.status === "anonymous") router.replace("/login");
  }, [state, router]);

  return (
    <div role="status" className="grid min-h-screen place-items-center text-muted">
      <p>Signing you in…</p>
    </div>
  );
}
