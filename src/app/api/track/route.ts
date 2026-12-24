import crypto from "node:crypto";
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

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "";
}

function maskIp(ip: string): string | undefined {
  if (!ip || ip === "::1" || ip === "127.0.0.1") return "Yerel";
  if (ip.includes(".")) {
    const parts = ip.split(".");
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.x.x`;
    }
  }
  if (ip.includes(":")) {
    const parts = ip.split(":").filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]}:${parts[1]}:…`;
    }
  }
  return undefined;
}

function getApproxCity(req: NextRequest): string | undefined {
  const raw = req.headers.get("x-vercel-ip-city");
  if (!raw) return undefined;
  try {
    const decoded = decodeURIComponent(raw).trim();
    return decoded ? decoded.slice(0, 40) : undefined;
  } catch {
    return raw.trim().slice(0, 40) || undefined;
  }
}

function buildVisitorKey(ip: string, visitorId: string, device: string): string {
  if (visitorId) {
    return `vid:${visitorId.slice(0, 24)}`;
  }
  if (ip) {
    const hash = crypto
      .createHash("sha256")
      .update(`${ip}|${device}`)
      .digest("hex")
      .slice(0, 10);
    return `ip:${hash}`;
  }
  return `dev:${device}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      type?: VisitEvent["type"] | "visit_ping";
      detail?: string;
      sessionId?: string;
      visitorId?: string;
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

    // Group live visit records by unique visitor (browser ID / IP) so repeated opens merge cleanly
    if (body.sessionId) {
      const cleanSessionId = body.sessionId.slice(0, 64);
      const cleanVisitorId = (body.visitorId || "").trim().slice(0, 32);
      const safeDuration = Math.max(
        0,
        Math.min(7200, Math.round(Number(body.durationSeconds) || 0))
      );
      const cleanStep = (body.step || "").trim().slice(0, 48);
      const device = detectDevice(req.headers.get("user-agent") || "");
      const clientIp = getClientIp(req);
      const ipMasked = maskIp(clientIp);
      const city = getApproxCity(req);
      const visitorKey = buildVisitorKey(clientIp, cleanVisitorId, device);
      const ipHashKey = clientIp ? buildVisitorKey(clientIp, "", device) : "";

      const existing = state.visits.find(
        (v) =>
          v.id === cleanSessionId ||
          v.lastSessionId === cleanSessionId ||
          (v.visitorKey && v.visitorKey === visitorKey) ||
          (ipHashKey && (v.visitorKey === ipHashKey || v.ipHash === ipHashKey))
      );

      if (existing) {
        existing.lastSeenAt = nowIso;
        existing.visitorKey = existing.visitorKey || visitorKey;
        if (ipHashKey) existing.ipHash = ipHashKey;
        if (ipMasked) existing.ipMasked = ipMasked;
        if (city) existing.city = city;

        const sameSession =
          existing.lastSessionId === cleanSessionId ||
          existing.id === cleanSessionId;

        if (sameSession) {
          const prevSessionDur = existing.lastSessionDuration ?? existing.durationSeconds;
          const delta = Math.max(0, safeDuration - prevSessionDur);
          existing.durationSeconds += delta;
          existing.lastSessionDuration = Math.max(prevSessionDur, safeDuration);
          existing.lastSessionId = cleanSessionId;
        } else {
          existing.visitCount = (existing.visitCount ?? 1) + 1;
          existing.lastSessionId = cleanSessionId;
          existing.lastSessionDuration = safeDuration;
          existing.durationSeconds += safeDuration;
        }

        if (cleanStep && !existing.steps.includes(cleanStep)) {
          existing.steps.push(cleanStep);
        }
      } else {
        state.visits.push({
          id: cleanSessionId,
          visitorKey,
          ipHash: ipHashKey || undefined,
          ipMasked,
          city,
          visitCount: 1,
          lastSessionId: cleanSessionId,
          lastSessionDuration: safeDuration,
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
