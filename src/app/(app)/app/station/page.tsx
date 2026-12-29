import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatMeasure } from "@/lib/format";
import { daysSince } from "@/lib/streak";
import { formatKennitala } from "@/lib/kennitala";
import { MemberActions } from "./member-actions";
import { MemberCard } from "./member-card";

export const metadata = {
  title: "Stöðin · Metabolic",
};

type Benchmark = {
  id: string;
  name: string;
  unit: string;
  higher_is_better: boolean;
  position: number;
};

export default async function StationPage({
  searchParams,
}: {
  searchParams: Promise<{ station?: string }>;
}) {
  const { station: stationParam } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, station_id, coach_station_ids")
    .eq("id", user!.id)
    .single();

  // Coaches and admins only.
  if (!profile || profile.role === "student") redirect("/app");
  const isAdmin = profile.role === "admin";

  const { data: stations } = await supabase
    .from("stations")
    .select("id, name, online_signup")
    .order("name", { ascending: true });
  const allStations = stations ?? [];

  // Stations this user may view: admins → all; coaches → primary + extras.
  const myIds = [
    profile.station_id,
    ...(profile.coach_station_ids ?? []),
  ].filter(Boolean) as string[];
  const allowedStations = isAdmin
    ? allStations
    : allStations.filter((s) => myIds.includes(s.id));
  const canSwitch = allowedStations.length > 1;

  const targetStationId =
    stationParam && allowedStations.some((s) => s.id === stationParam)
      ? stationParam
      : allowedStations[0]?.id ?? profile.station_id;
  const targetStation = allStations.find((s) => s.id === targetStationId);
  const stationOnlineSignup = !!targetStation?.online_signup;

  const { data: members } = targetStationId
    ? await supabase
        .from("profiles")
        .select("id, full_name, role, status, can_build_programs, nutrition_coaching, can_use_travel")
        .eq("station_id", targetStationId)
        .order("full_name", { ascending: true })
    : { data: [] };
  const roster = members ?? [];
  const memberIds = roster.map((m) => m.id);
  const nameById = new Map(roster.map((m) => [m.id, m.full_name ?? "—"]));

  const { data: benchmarks } = await supabase
    .from("benchmarks")
    .select("id, name, unit, higher_is_better, position")
    .order("position", { ascending: true });
  const benchList = (benchmarks ?? []) as Benchmark[];

  const { data: pbs } = memberIds.length
    ? await supabase
        .from("personal_bests")
        .select("user_id, value, benchmark_id")
        .in("user_id", memberIds)
    : { data: [] };
  const pbList = pbs ?? [];

  // Best value per (benchmark, member).
  const best = new Map<string, Map<string, number>>();
  const pbCount = new Map<string, number>();
  for (const pb of pbList) {
    pbCount.set(pb.user_id, (pbCount.get(pb.user_id) ?? 0) + 1);
    const bm = benchList.find((b) => b.id === pb.benchmark_id);
    if (!bm) continue;
    if (!best.has(pb.benchmark_id)) best.set(pb.benchmark_id, new Map());
    const um = best.get(pb.benchmark_id)!;
    const cur = um.get(pb.user_id);
    const better =
      cur == null || (bm.higher_is_better ? pb.value > cur : pb.value < cur);
    if (better) um.set(pb.user_id, pb.value);
  }

  const leaderboards = benchList
    .map((bm) => {
      const um = best.get(bm.id);
      if (!um || um.size === 0) return null;
      const rows = [...um.entries()]
        .map(([uid, value]) => ({ name: nameById.get(uid) ?? "—", value }))
        .sort((a, b) =>
          bm.higher_is_better ? b.value - a.value : a.value - b.value,
        );
      return { benchmark: bm, rows };
    })
    .filter(Boolean) as { benchmark: Benchmark; rows: { name: string; value: number }[] }[];

  // Weekly plans for this station (oversight; admin can switch stations above).
  const { data: stationWeeks } = targetStationId
    ? await supabase
        .from("weekly_plans")
        .select("id, title, level, week_starting, programs_json, owner_id")
        .eq("station_id", targetStationId)
        .order("created_at", { ascending: false })
        .limit(8)
    : { data: [] };
  const weeks = stationWeeks ?? [];

  // Member activity — last logged workout per member, to spot who has dropped off.
  const { data: actLogs } = memberIds.length
    ? await supabase
        .from("workout_logs")
        .select("user_id, logged_on")
        .in("user_id", memberIds)
    : { data: [] as { user_id: string; logged_on: string }[] };
  const lastActive = new Map<string, string>();
  for (const l of actLogs ?? []) {
    const prev = lastActive.get(l.user_id);
    if (!prev || l.logged_on > prev) lastActive.set(l.user_id, l.logged_on);
  }

  // Split the roster into meaningful groups so the pending-approval queue and
  // the active roster aren't buried in one long alphabetical list.
  const pendingMembers = roster.filter(
    (m) => m.role === "student" && m.status === "pending",
  );
  // Online membership signups (kennitala + plan) for this station — admin-only
  // by RLS, so coaches never see them. Shown on pending cards and kept in the
  // "Netskráningar" list after approval, so the greiðsluseðill can still be
  // issued once someone has approved the member.
  type Signup = {
    user_id: string;
    kennitala: string;
    plan_title: string;
    plan_price: string | null;
    created_at: string;
  };
  let onlineSignups: Signup[] = [];
  if (isAdmin && targetStationId) {
    const { data: signups } = await supabase
      .from("membership_signups")
      .select("user_id, kennitala, plan_title, plan_price, created_at")
      .eq("station_id", targetStationId)
      .order("created_at", { ascending: false });
    onlineSignups = signups ?? [];
  }
  const signupById = new Map(onlineSignups.map((s) => [s.user_id, s]));
  const statusById = new Map(roster.map((m) => [m.id, m.status]));
  // Members who have since moved station aren't in the roster — look them up.
  const missingNameIds = onlineSignups
    .map((s) => s.user_id)
    .filter((id) => !nameById.has(id));
  if (missingNameIds.length > 0) {
    const { data: others } = await supabase
      .from("profiles")
      .select("id, full_name, status")
      .in("id", missingNameIds);
    for (const o of others ?? []) {
      nameById.set(o.id, o.full_name ?? "—");
      statusById.set(o.id, o.status);
    }
  }
  const coaches = roster.filter((m) => m.role !== "student");
  const activeStudents = roster.filter(
    (m) => m.role === "student" && m.status === "active",
  );
  const suspendedStudents = roster.filter(
    (m) => m.role === "student" && m.status === "suspended",
  );

  // Last-active label + at-risk colour per member, from their most recent log.
  const activityMeta = (
    id: string,
  ): { label: string; risk: "none" | "warn" | "at" } => {
    const days = daysSince(lastActive.get(id) ?? null);
    if (days == null) return { label: "Aldrei skráð", risk: "at" };
    if (days === 0) return { label: "Í dag", risk: "none" };
    if (days === 1) return { label: "Í gær", risk: "none" };
    const risk = days >= 14 ? "at" : days >= 7 ? "warn" : "none";
    return { label: `fyrir ${days} dögum`, risk };
  };

  // One roster card. Clicking the name opens a modal with that member's
  // activity (recent logged workouts); the card itself shows their last-active
  // status so at-risk members still stand out at a glance.
  const memberCard = (m: (typeof roster)[number]) => {
    const { label, risk } = activityMeta(m.id);
    return (
      <MemberCard
        key={m.id}
        member={{
          id: m.id,
          full_name: m.full_name,
          role: m.role,
          status: m.status,
          can_build_programs: m.can_build_programs,
          nutrition_coaching: m.nutrition_coaching,
          can_use_travel: m.can_use_travel,
        }}
        pbCount={pbCount.get(m.id) ?? 0}
        isAdmin={isAdmin}
        lastLabel={label}
        risk={risk}
      />
    );
  };

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <div className="mb-8">
        <div className="font-mono text-xs tracking-widest text-accent uppercase">
          Stöðvar-yfirlit
        </div>
        <h1 className="mt-2 text-3xl font-bold">
          {targetStation?.name ?? "Stöðin"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {activeStudents.length} virkir iðkendur · {coaches.length} þjálfarar
          {pendingMembers.length > 0 && (
            <span className="text-amber-400">
              {" "}
              · {pendingMembers.length} í bið
            </span>
          )}{" "}
          · {pbList.length} skráð met. Þjálfarar sjá sína stöð; aðrar stöðvar eru
          faldar.
        </p>
        <div className="mt-4">
          <Link
            href={
              canSwitch && targetStationId
                ? `/app/station/timetable?station=${targetStationId}`
                : "/app/station/timetable"
            }
            className="inline-block rounded-md border border-border bg-muted px-4 py-2 text-sm font-medium hover:border-accent transition"
          >
            Breyta tímatöflu →
          </Link>
        </div>
      </div>

      {/* Switch station (admins, and coaches with more than one station) */}
      {canSwitch && (
        <div className="mb-8 flex flex-wrap gap-2">
          {allowedStations.map((s) => (
            <Link
              key={s.id}
              href={`/app/station?station=${s.id}`}
              className={`rounded-full border px-3 py-1.5 text-sm transition ${
                s.id === targetStationId
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {s.name}
            </Link>
          ))}
        </div>
      )}

      {/* Pending approvals — the coach's most actionable queue, up top */}
      {pendingMembers.length > 0 && (
        <div className="mb-8 rounded-lg border border-amber-400/40 bg-amber-400/5 p-4">
          <div className="mb-1 flex items-center gap-2">
            <h2 className="font-semibold">Bíða samþykkis</h2>
            <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-xs font-medium text-amber-400">
              {pendingMembers.length}
            </span>
          </div>
          <p className="mb-3 text-xs text-muted-foreground">
            Nýskráðir iðkendur — samþykktu til að veita aðgang.
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {pendingMembers.map((m) => (
              <li
                key={m.id}
                className="rounded-md border border-border bg-background px-3 py-2 text-sm"
              >
                <div className="truncate font-medium">
                  {m.full_name ?? "—"}
                </div>
                {isAdmin && stationOnlineSignup && !signupById.has(m.id) && (
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    Æfir nú þegar — biður bara um aðgang að appinu
                  </div>
                )}
                {signupById.has(m.id) && (
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    <span className="font-mono">
                      kt. {formatKennitala(signupById.get(m.id)!.kennitala)}
                    </span>
                    {" · "}
                    {signupById.get(m.id)!.plan_title}
                    {signupById.get(m.id)!.plan_price
                      ? ` (${signupById.get(m.id)!.plan_price})`
                      : ""}
                  </div>
                )}
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <MemberActions
                    memberId={m.id}
                    memberName={m.full_name}
                    status={m.status}
                    canDelete={isAdmin}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Online membership signups — admin only; stays after approval so the
          greiðsluseðill details are never lost */}
      {isAdmin && onlineSignups.length > 0 && (
        <details className="mb-8 rounded-lg border border-border bg-muted p-4">
          <summary className="flex cursor-pointer list-none items-center gap-2">
            <h2 className="font-semibold">Netskráningar</h2>
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">
              {onlineSignups.length}
            </span>
            <span className="ml-auto text-xs text-muted-foreground">
              Aðeins admin · smelltu til að opna
            </span>
          </summary>
          <p className="mt-2 mb-3 text-xs text-muted-foreground">
            Skráningar af vefnum með kennitölu og áskrift, fyrir greiðsluseðla.
          </p>
          <ul className="divide-y divide-border">
            {onlineSignups.map((s) => {
              const st = statusById.get(s.user_id);
              return (
                <li
                  key={s.user_id}
                  className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2 text-sm"
                >
                  <span className="font-medium">
                    {nameById.get(s.user_id) ?? "—"}
                  </span>
                  <span className="font-mono text-xs">
                    kt. {formatKennitala(s.kennitala)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {s.plan_title}
                    {s.plan_price ? ` (${s.plan_price})` : ""}
                  </span>
                  <span className="ml-auto flex items-baseline gap-2 text-xs text-muted-foreground">
                    {st === "pending" && (
                      <span className="text-amber-400">Í bið</span>
                    )}
                    {st === "suspended" && <span>Óvirkur</span>}
                    {new Date(s.created_at).toLocaleDateString("is-IS", {
                      timeZone: "Atlantic/Reykjavik",
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </li>
              );
            })}
          </ul>
        </details>
      )}

      {/* Leaderboards */}
      <div className="mb-8">
        <h2 className="mb-4 font-semibold">Leaderboards</h2>
        {leaderboards.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Engin met skráð á þessari stöð enn.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {leaderboards.map(({ benchmark, rows }) => (
              <div
                key={benchmark.id}
                className="rounded-lg border border-border bg-muted p-4"
              >
                <div className="font-mono text-[10px] tracking-widest text-accent uppercase">
                  {benchmark.name}
                </div>
                <ol className="mt-3 space-y-1.5">
                  {rows.slice(0, 5).map((r, i) => (
                    <li
                      key={r.name + i}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`w-4 text-right font-mono text-xs ${
                            i === 0 ? "text-accent" : "text-muted-foreground"
                          }`}
                        >
                          {i + 1}
                        </span>
                        {r.name}
                      </span>
                      <span className="font-medium">
                        {formatMeasure(r.value, benchmark.unit)}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Roster — full width, grouped, responsive card grid */}
      <div className="mb-8">
        <h2 className="mb-4 font-semibold">Iðkendur</h2>
        {roster.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Engir skráðir á þessari stöð.
          </p>
        ) : (
          <div className="space-y-6">
            {coaches.length > 0 && (
              <section>
                <h3 className="mb-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  Þjálfarar ({coaches.length})
                </h3>
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {coaches.map(memberCard)}
                </ul>
              </section>
            )}

            <section>
              <h3 className="mb-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Virkir iðkendur ({activeStudents.length})
              </h3>
              {activeStudents.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Engir virkir iðkendur.
                </p>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {activeStudents.map(memberCard)}
                </ul>
              )}
            </section>

            {suspendedStudents.length > 0 && (
              <section>
                <h3 className="mb-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  Lokaðir aðgangar ({suspendedStudents.length})
                </h3>
                <ul className="grid gap-2 opacity-70 sm:grid-cols-2 lg:grid-cols-3">
                  {suspendedStudents.map(memberCard)}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>

      {/* Weekly plans for this station */}
      <div className="mt-8">
        <h2 className="mb-4 font-semibold">Vikur stöðvarinnar</h2>
        {weeks.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Engar vistaðar vikur á þessari stöð enn.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {weeks.map((w) => {
              const slots = Array.isArray(w.programs_json)
                ? w.programs_json.length
                : 0;
              return (
                <li key={w.id}>
                  <Link
                    href={`/app/programs/weeks/${w.id}`}
                    className="flex items-center justify-between px-4 py-3 text-sm hover:bg-muted"
                  >
                    <span>
                      {w.title || `Vika ${w.week_starting}`}
                      <span className="ml-2 font-mono text-xs text-accent">
                        {w.level}
                      </span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {nameById.get(w.owner_id) ?? "—"}
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {w.week_starting} · {slots} tímar →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
