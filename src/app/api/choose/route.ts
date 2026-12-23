import { NextRequest, NextResponse } from "next/server";
import { DONATION_CAUSES } from "@/config/birthday";
import { sendOwnerNotification } from "@/lib/notify";
import { getAppState, saveAppState, toPublicState } from "@/lib/storage";

export const dynamic = "force-dynamic";

function makeCertificateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `PTK-2026-${suffix}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      causeId?: string;
      noteFromHer?: string;
    };
    const cause = DONATION_CAUSES.find((c) => c.id === body.causeId);
    if (!cause) {
      return NextResponse.json(
        { error: "Geçersiz bağış seçeneği." },
        { status: 400 }
      );
    }

    const state = await getAppState();
    if (state.donation?.status === "fulfilled") {
      return NextResponse.json(
        { error: "Bu bağış zaten gerçekleştirildi." },
        { status: 409 }
      );
    }

    const cleanNote = (body.noteFromHer || "").trim().slice(0, 240);
    const now = new Date().toISOString();

    state.donation = {
      causeId: cause.id,
      causeTitle: cause.title,
      organization: cause.organization,
      noteFromHer: cleanNote || undefined,
      chosenAt: now,
      certificateCode: state.donation?.certificateCode || makeCertificateCode(),
      status: "chosen",
    };

    state.events.push({
      type: "donation_chosen",
      detail: `${cause.organization} — ${cause.title}`,
      timestamp: now,
    });

    await saveAppState(state);

    await sendOwnerNotification(
      "Petek bağış seçimini yaptı!",
      `Kurum: ${cause.organization} (${cause.title})\nKod: ${state.donation.certificateCode}${
        cleanNote ? `\nNotu: "${cleanNote}"` : ""
      }`
    );

    return NextResponse.json(toPublicState(state));
  } catch (error) {
    console.error("POST /api/choose failed:", error);
    return NextResponse.json(
      { error: "Seçim kaydedilirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
