import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { canUseTravel } from "@/lib/home/access";
import type { Level } from "@/lib/home/types";
import { TravelFlow } from "./travel-flow";

export const metadata = { title: "Ferðaæfing · Metabolic" };

export default async function TravelPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: lastLevel }] = await Promise.all([
    supabase.from("profiles").select("role, status, can_use_travel").eq("id", user.id).single(),
    supabase
      .from("workout_logs")
      .select("level")
      .eq("user_id", user.id)
      .in("level", ["MB1", "MB2", "MB3"])
      .order("logged_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (!canUseTravel(profile)) {
    return (
      <main className="mx-auto max-w-xl px-6 py-16 text-center">
        <div className="font-mono text-xs tracking-widest text-accent uppercase">Ferðaæfing</div>
        <h1 className="mt-3 text-2xl font-bold">Kemur bráðum</h1>
        <p className="mt-3 text-muted-foreground">
          Ferðaæfing er í prófun hjá hópi iðkenda. Talaðu við þjálfarann þinn ef þú ert á leið í ferðalag
          og vilt prófa.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-6">
        <div className="font-mono text-xs tracking-widest text-accent uppercase">Ferðaæfing</div>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Æfing hvar sem er</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Segðu okkur hvaða búnað þú hefur og þú færð eina Metabolic-æfingu til að gera núna.
        </p>
      </div>
      <TravelFlow initialLevel={(lastLevel?.level as Level | undefined) ?? null} />
    </main>
  );
}
