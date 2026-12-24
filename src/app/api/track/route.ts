import { NextRequest, NextResponse } from "next/server";
import { sendOwnerNotification } from "@/lib/notify";
import { getAppState, saveAppState, VisitEvent } from "@/lib/storage";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set<VisitEvent["type"] | "visit_ping">([
  "page_open",
  "star_explore",
  "visit_ping",
]);

function detectDevice(ua: string): string {
  if (/iPhone/i.test(ua)) return "iPhone";
  if (/iPad/i.test(ua)) return "iPad";
  if (/Android/i.test(ua)) return "Android";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Macintosh/i.test(ua)) return "Mac";
  return "Tarayıcı";
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      type?: VisitEvent["type"] | "visit_ping";
      detail?: string;
      sessionId?: string;
      durationSeconds?: number;
      step?: string;
    };

    if (!body.type || !ALLOWED_TYPES.has(body.type)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const state = await getAppState();
    if (!Array.isArray(state.visits)) state.visits = [];
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    // Update or create live visit session (duration + channels visited)
    if (body.sessionId) {
      const cleanId = body.sessionId.slice(0, 64);
      const safeDuration = Math.max(
        0,
        Math.min(7200, Math.round(Number(body.durationSeconds) || 0))
      );
      const cleanStep = (body.step || "").trim().slice(0, 48);
      const existing = state.visits.find((v) => v.id === cleanId);

      if (existing) {
        existing.lastSeenAt = nowIso;
        existing.durationSeconds = Math.max(
          existing.durationSeconds,
          safeDuration
        );
        if (cleanStep && !existing.steps.includes(cleanStep)) {
          existing.steps.push(cleanStep);
        }
      } else {
        const device = detectDevice(req.headers.get("user-agent") || "");
        state.visits.push({
          id: cleanId,
          startedAt: nowIso,
          lastSeenAt: nowIso,
          durationSeconds: safeDuration,
          device,
          steps: cleanStep ? [cleanStep] : ["Sayfayı açtı"],
        });
      }

      if (body.type === "page_open") {
        const lastOpen = [...state.events]
          .reverse()
          .find((e) => e.type === "page_open");
        const withinCooldown =
          lastOpen &&
          nowMs - new Date(lastOpen.timestamp).getTime() < 20 * 60 * 1000;
        if (!withinCooldown) {
          state.events.push({
            type: "page_open",
            detail: (body.detail || "Sayfa açıldı").slice(0, 120),
            timestamp: nowIso,
          });
          await sendOwnerNotification(
            "Site açıldı!",
            body.detail || "Petek 25 Aralık sayfasını görüntüledi."
          );
        }
      }

      await saveAppState(state);
      return NextResponse.json({ ok: true });
    }

    // Legacy event fallback
    if (body.type === "page_open" || body.type === "star_explore") {
      const lastSame = [...state.events]
        .reverse()
        .find((e) => e.type === body.type);
      const withinCooldown =
        lastSame &&
        nowMs - new Date(lastSame.timestamp).getTime() < 20 * 60 * 1000;

      if (!withinCooldown) {
        state.events.push({
          type: body.type,
          detail: (body.detail || "").slice(0, 120),
          timestamp: nowIso,
        });
        await saveAppState(state);

        if (body.type === "page_open") {
          await sendOwnerNotification(
            "Site açıldı!",
            body.detail || "Petek 25 Aralık sayfasını görüntüledi."
          );
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
