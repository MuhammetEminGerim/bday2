import { NextRequest, NextResponse } from "next/server";
import { BIRTHDAY_CONFIG } from "@/config/birthday";
import { sendOwnerNotification } from "@/lib/notify";
import { getAppState, saveAppState, toPublicState } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { wishText?: string };
    const wishText = (body.wishText || "").trim();

    if (!wishText || wishText.length < 2) {
      return NextResponse.json(
        { error: "Lütfen kısa da olsa bir not yaz." },
        { status: 400 }
      );
    }

    if (wishText.length > 600) {
      return NextResponse.json(
        { error: "Not en fazla 600 karakter olabilir." },
        { status: 400 }
      );
    }

    const state = await getAppState();
    const now = new Date().toISOString();

    state.capsule = {
      wishText,
      sealedAt: now,
      unlockDate: BIRTHDAY_CONFIG.nextCapsuleDateIso,
    };

    state.events.push({
      type: "capsule_sealed",
      detail: `2027 kapsülü mühürlendi (${wishText.length} karakter)`,
      timestamp: now,
    });

    await saveAppState(state);

    await sendOwnerNotification(
      "2027 Zaman Kapsülü Mühürlendi!",
      `Petek'in notu:\n"${wishText}"`
    );

    return NextResponse.json(toPublicState(state));
  } catch (error) {
    console.error("POST /api/capsule failed:", error);
    return NextResponse.json(
      { error: "Kapsül mühürlenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
