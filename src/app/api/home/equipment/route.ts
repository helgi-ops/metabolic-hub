import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUseTravel } from "@/lib/home/access";
import { detectEquipment } from "@/lib/ai/equipment-photo";

// Ferðaæfing: myndgreining á búnaði (docs/heimaaefing-lysing.md, kafli 7).
// Krefst innskráningar og aðgangs að Ferðaæfingu. Hámark 10 greiningar á dag;
// línan í equipment_scans er skráð ÁÐUR en kallað er á líkanið. Myndirnar eru
// hvorki vistaðar né skráðar.

const DAILY_LIMIT = 10;
const MAX_IMAGES = 8; // 1–3 myndir, eða 6–8 rammar úr einu myndbandi
const MAX_TOTAL_BASE64 = 4_200_000; // undir 4,5 MB hámarki Vercel

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Ekki innskráð/ur." }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status, can_use_travel")
    .eq("id", user.id)
    .single();
  if (!canUseTravel(profile)) {
    return NextResponse.json({ error: "Þú hefur ekki aðgang að Ferðaæfingu enn." }, { status: 403 });
  }

  let body: { images?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Ógild beiðni." }, { status: 400 });
  }
  const images = Array.isArray(body.images)
    ? body.images.filter((s): s is string => typeof s === "string" && s.length > 0)
    : [];
  const total = images.reduce((n, s) => n + s.length, 0);
  if (images.length === 0 || images.length > MAX_IMAGES || total > MAX_TOTAL_BASE64) {
    return NextResponse.json({ error: "Myndirnar eru of margar eða of stórar." }, { status: 400 });
  }

  // Dagskvóti: síðasti sólarhringur. Skráð áður en líkanið er kallað.
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("equipment_scans")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", since);
  if ((count ?? 0) >= DAILY_LIMIT) {
    return NextResponse.json(
      { error: `Þú hefur notað ${DAILY_LIMIT} greiningar síðasta sólarhringinn. Veldu búnað af lista.` },
      { status: 429 },
    );
  }
  const { error: scanError } = await supabase.from("equipment_scans").insert({ user_id: user.id });
  if (scanError) return NextResponse.json({ error: "Tókst ekki að hefja greiningu." }, { status: 500 });

  try {
    const items = await detectEquipment(images.map((base64) => ({ base64, mediaType: "image/jpeg" })));
    return NextResponse.json({ items });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    const missingKey = msg.includes("ANTHROPIC_API_KEY");
    return NextResponse.json(
      {
        error: missingKey
          ? "Myndgreining er ekki virkjuð enn."
          : "Þetta tókst ekki. Reyndu aftur eða veldu búnað af lista.",
      },
      { status: missingKey ? 503 : 502 },
    );
  }
}
