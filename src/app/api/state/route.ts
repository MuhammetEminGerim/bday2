import { NextResponse } from "next/server";
import { getAppState, toPublicState } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await getAppState();
    return NextResponse.json(toPublicState(state));
  } catch (error) {
    console.error("GET /api/state failed:", error);
    return NextResponse.json(
      { error: "Durum bilgisi alınamadı." },
      { status: 500 }
    );
  }
}
