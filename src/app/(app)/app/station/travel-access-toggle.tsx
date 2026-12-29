"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Admin/coach switch: gives a member access to Ferðaæfing (test group).
// Coaches and admins always have access, so this is only shown on students.
export function TravelAccessToggle({
  memberId,
  enabled,
}: {
  memberId: string;
  enabled: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      const supabase = createClient();
      const { error } = await supabase.rpc("set_travel_access", {
        member: memberId,
        enabled: !enabled,
      });
      if (!error) router.refresh();
    });
  }

  return (
    <button
      onClick={toggle}
      disabled={pending}
      title={
        enabled
          ? "Ferðaæfing virk: smelltu til að taka aðganginn af"
          : "Veita þessum iðkanda aðgang að Ferðaæfingu (prófunarhópur)"
      }
      className={`rounded-md border px-2.5 py-1 text-xs transition disabled:opacity-50 ${
        enabled
          ? "border-accent bg-accent/15 text-accent hover:bg-accent/25"
          : "border-border text-muted-foreground hover:text-foreground"
      }`}
    >
      {enabled ? "Ferðaæfing ✓" : "Ferðaæfing"}
    </button>
  );
}
