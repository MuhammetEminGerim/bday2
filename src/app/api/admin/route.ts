import { NextRequest, NextResponse } from "next/server";
import { getAppState, getStorageMode, saveAppState } from "@/lib/storage";

export const dynamic = "force-dynamic";

function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.ADMIN_PASSWORD || "petek2026";
  const provided = req.headers.get("x-admin-password") || "";
  return provided.length > 0 && provided === expected;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const state = await getAppState();
    return NextResponse.json({
      state,
      storageMode: getStorageMode(),
      notificationsConfigured: Boolean(
        process.env.DISCORD_WEBHOOK_URL ||
          (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID)
      ),
    });
  } catch (error) {
    console.error("GET /api/admin failed:", error);
    return NextResponse.json(
      { error: "Veriler yüklenemedi." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      action?: "fulfill" | "reset_donation" | "reset_capsule" | "reset_visits";
      receiptImageData?: string;
      receiptNote?: string;
    };

    const state = await getAppState();
    const now = new Date().toISOString();

    if (body.action === "fulfill") {
      if (!state.donation) {
        return NextResponse.json(
          { error: "Henüz seçilmiş bir bağış yok." },
          { status: 400 }
        );
      }

      if (
        body.receiptImageData &&
        body.receiptImageData.length > 1_200_000
      ) {
        return NextResponse.json(
          { error: "Görsel çok büyük. Lütfen 1 MB altında bir görsel seçin." },
          { status: 400 }
        );
      }

      state.donation = {
        ...state.donation,
        status: "fulfilled",
        receiptImageData:
          body.receiptImageData || state.donation.receiptImageData,
        receiptNote: (body.receiptNote || "").trim().slice(0, 300) || undefined,
        fulfilledAt: now,
      };
      state.events.push({
        type: "receipt_uploaded",
        detail: "Bağış dekontu / sertifikası eklendi",
        timestamp: now,
      });
    } else if (body.action === "reset_donation") {
      state.donation = null;
    } else if (body.action === "reset_capsule") {
      state.capsule = null;
    } else if (body.action === "reset_visits") {
      state.visits = [];
      state.events = [];
    } else {
      return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
    }

    await saveAppState(state);
    return NextResponse.json({ state });
  } catch (error) {
    console.error("POST /api/admin failed:", error);
    return NextResponse.json(
      { error: "İşlem kaydedilemedi." },
      { status: 500 }
    );
  }
}
