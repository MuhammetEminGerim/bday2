import { NextRequest, NextResponse } from "next/server";
import { sendOwnerNotification } from "@/lib/notify";
import { getAppState, saveAppState, VisitEvent } from "@/lib/storage";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set<VisitEvent["type"]>([
  "page_open",
  "star_explore",
]);

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      type?: VisitEvent["type"];
      detail?: string;
    };

    if (!body.type || !ALLOWED_TYPES.has(body.type)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const state = await getAppState();
    const now = Date.now();

    const lastSame = [...state.events]
      .reverse()
      .find((e) => e.type === body.type);
    const cooldownMs = 20 * 60 * 1000;
    const withinCooldown =
      lastSame && now - new Date(lastSame.timestamp).getTime() < cooldownMs;

    if (!withinCooldown) {
      state.events.push({
        type: body.type,
        detail: (body.detail || "").slice(0, 120),
        timestamp: new Date(now).toISOString(),
      });
      await saveAppState(state);

      if (body.type === "page_open") {
        await sendOwnerNotification(
          "Site açıldı!",
          body.detail || "Petek 25 Aralık sayfasını görüntüledi."
        );
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
