"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { BIRTHDAY_CONFIG } from "@/config/birthday";
import type { DonationRecord } from "@/lib/storage";

function drawCornerBlossom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.fillStyle = "rgba(232, 166, 185, 0.45)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-12, -10, -10, -28, -2, -30);
    ctx.lineTo(0, -24);
    ctx.lineTo(2, -30);
    ctx.bezierCurveTo(10, -28, 12, -10, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(176, 139, 87, 0.7)";
  ctx.fill();
  ctx.restore();
}

export function CertificateCard({ donation }: { donation: DonationRecord }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 1200;
    const h = 760;
    canvas.width = w;
    canvas.height = h;

    // Warm pearl-ivory cotton paper backdrop
    const bg = ctx.createRadialGradient(
      w * 0.5,
      h * 0.35,
      40,
      w * 0.5,
      h * 0.5,
      w * 0.72
    );
    bg.addColorStop(0, "#fffdfb");
    bg.addColorStop(0.7, "#fdf7f3");
    bg.addColorStop(1, "#f7ecee");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle corner blossoms
    drawCornerBlossom(ctx, 118, 118, 1.35);
    drawCornerBlossom(ctx, 174, 88, 0.85);
    drawCornerBlossom(ctx, w - 118, 118, 1.35);
    drawCornerBlossom(ctx, w - 174, 88, 0.85);
    drawCornerBlossom(ctx, 118, h - 118, 0.9);
    drawCornerBlossom(ctx, w - 118, h - 118, 0.9);

    // Outer & inner antique gold-rose borders
    ctx.strokeStyle = "rgba(184, 93, 118, 0.42)";
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, w - 64, h - 64);

    ctx.strokeStyle = "rgba(176, 139, 87, 0.32)";
    ctx.lineWidth = 1;
    ctx.strokeRect(46, 46, w - 92, h - 92);

    // Top emblem
    drawCornerBlossom(ctx, w / 2, 108, 0.95);

    // Header
    ctx.fillStyle = "#b85d76";
    ctx.font = "500 22px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("25 ARALIK 2026 · İYİLİK HATIRA SERTİFİKASI", w / 2, 176);

    // Recipient name
    ctx.fillStyle = "#2e2026";
    ctx.font = "600 68px Georgia, serif";
    ctx.fillText(BIRTHDAY_CONFIG.recipientHonorific, w / 2, 266);

    // Subtitle
    ctx.fillStyle = "#6c545d";
    ctx.font = "400 23px sans-serif";
    ctx.fillText(
      "22. yaşının hatırasına, senin seçiminle dünyaya açan bir çiçek:",
      w / 2,
      328
    );

    // Chosen Organization & Cause box
    ctx.fillStyle = "rgba(249, 239, 242, 0.85)";
    ctx.fillRect(160, 368, w - 320, 140);
    ctx.strokeStyle = "rgba(184, 93, 118, 0.35)";
    ctx.strokeRect(160, 368, w - 320, 140);

    ctx.fillStyle = "#b85d76";
    ctx.font = "600 32px Georgia, serif";
    ctx.fillText(donation.organization, w / 2, 424);

    ctx.fillStyle = "#2e2026";
    ctx.font = "400 24px sans-serif";
    ctx.fillText(donation.causeTitle, w / 2, 474);

    // Bottom metadata
    const formattedDate = new Date(donation.chosenAt).toLocaleDateString(
      "tr-TR",
      { day: "numeric", month: "long", year: "numeric" }
    );

    ctx.textAlign = "left";
    ctx.fillStyle = "#6c545d";
    ctx.font = "400 18px sans-serif";
    ctx.fillText(`Sertifika Kodu: ${donation.certificateCode}`, 84, 628);
    ctx.fillText(`Hatıra Şehri: ${BIRTHDAY_CONFIG.cityLabel}`, 84, 662);

    ctx.textAlign = "right";
    ctx.fillStyle = "#b85d76";
    ctx.font = "italic 500 28px Georgia, serif";
    ctx.fillText(BIRTHDAY_CONFIG.senderName, w - 84, 634);
    ctx.fillStyle = "#6c545d";
    ctx.font = "400 18px sans-serif";
    ctx.fillText(formattedDate, w - 84, 666);

    setPreviewUrl(canvas.toDataURL("image/png"));
  }, [donation]);

  const handleDownload = () => {
    if (!previewUrl) return;
    const link = document.createElement("a");
    link.href = previewUrl;
    link.download = `${donation.certificateCode}-petek-2026.png`;
    link.click();
  };

  return (
    <div className="space-y-4">
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      {previewUrl && (
        <div className="overflow-hidden rounded-2xl border border-[#e6d1d7] bg-[#fffdfb] shadow-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Kişiselleştirilmiş bağış hatıra sertifikası"
            className="h-auto w-full block"
          />
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex items-center gap-2 rounded-full bg-[#b85d76] px-6 py-2.5 text-sm font-medium text-[#fffdfb] shadow-sm transition-opacity hover:opacity-90"
        >
          <Download className="h-4 w-4" />
          <span>Sertifikayı İndir (PNG)</span>
        </button>
      </div>
    </div>
  );
}
