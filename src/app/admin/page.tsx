"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  RotateCcw,
  Upload,
} from "lucide-react";
import type { BirthdayAppState } from "@/lib/storage";

interface AdminPayload {
  state: BirthdayAppState;
  storageMode: "blob" | "upstash" | "supabase" | "local";
  notificationsConfigured: boolean;
}

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Dosya okunamadı."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Görsel yüklenemedi."));
      img.onload = () => {
        const maxWidth = 1280;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas hazırlanamadı."));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s} sn`;
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return rem === 0 ? `${mins} dk` : `${mins} dk ${rem} sn`;
}

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [data, setData] = useState<AdminPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [receiptNote, setReceiptNote] = useState("");
  const [receiptPreview, setReceiptPreview] = useState<string | undefined>(
    undefined
  );
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [ignoreThisDevice, setIgnoreThisDevice] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem("petek_ignore_owner_visits") === "1";
    } catch {
      return false;
    }
  });

  const toggleIgnoreDevice = () => {
    const next = !ignoreThisDevice;
    setIgnoreThisDevice(next);
    try {
      if (next) {
        window.localStorage.setItem("petek_ignore_owner_visits", "1");
      } else {
        window.localStorage.removeItem("petek_ignore_owner_visits");
      }
    } catch {
      // Ignore storage errors
    }
  };

  const fetchAdminData = async (pw: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin", {
        headers: { "x-admin-password": pw },
      });
      if (!res.ok) {
        setError("Şifre hatalı veya erişim reddedildi.");
        setData(null);
        return;
      }
      const json = (await res.json()) as AdminPayload;
      setData(json);
      setReceiptNote(json.state.donation?.receiptNote || "");
    } catch {
      setError("Sunucuya bağlanılamadı.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAdminData(password);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setReceiptPreview(compressed);
      setActionMsg(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Görsel sıkıştırılamadı."
      );
    }
  };

  const runAction = async (
    action: "fulfill" | "reset_donation" | "reset_capsule" | "reset_visits"
  ) => {
    setLoading(true);
    setActionMsg(null);
    setError(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": password,
        },
        body: JSON.stringify({
          action,
          receiptImageData: receiptPreview,
          receiptNote,
        }),
      });
      const json = (await res.json()) as {
        state?: BirthdayAppState;
        error?: string;
      };
      if (!res.ok || !json.state) {
        setError(json.error || "İşlem başarısız.");
        return;
      }
      setData((prev) => (prev ? { ...prev, state: json.state! } : null));
      setActionMsg(
        action === "fulfill"
          ? "Bağış dekontu ve notu sitede yayınlandı."
          : "Kayıt sıfırlandı."
      );
    } catch {
      setError("İşlem sırasında hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  if (!data) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-12">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-[#6c545d] hover:text-[#2e2026]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Ana sayfaya dön</span>
        </Link>

        <form
          onSubmit={handleLogin}
          className="rounded-2xl border border-[#ead9dd] bg-[#fffdfb] p-7 shadow-sm space-y-5"
        >
          <div className="flex items-center gap-2.5 text-[#b85d76]">
            <Lock className="h-5 w-5" />
            <h1 className="font-serif text-2xl text-[#2e2026]">
              Yönetim Paneli
            </h1>
          </div>

          <p className="text-sm text-[#6c545d]">
            Seçilen bağışı görmek, dekont yüklemek ve 2027 kapsül notunu okumak
            için yönetim şifreni gir.
          </p>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Yönetim şifresi (varsayılan: petek2026)"
            required
            className="w-full rounded-xl border border-[#e5cfd5] bg-[#fdf9f6] px-4 py-3 text-sm text-[#2e2026] placeholder:text-[#a28b93] focus:border-[#b85d76] focus:outline-none"
          />

          {error && <p className="text-sm text-[#b84a5e]">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#b85d76] py-3 text-sm font-medium text-[#fffdfb] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Kontrol ediliyor..." : "Giriş Yap"}
          </button>
        </form>
      </main>
    );
  }

  const { state } = data;

  return (
    <main className="mx-auto max-w-4xl px-5 py-12 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-[#6c545d] hover:text-[#2e2026]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Siteye dön</span>
        </Link>

        <div className="flex items-center gap-4 text-xs text-[#6c545d]">
          <span>Depolama: {data.storageMode}</span>
          <span>
            Bildirim:{" "}
            {data.notificationsConfigured ? "Aktif" : "Webhook ayarlanmadı"}
          </span>
        </div>
      </div>

      <h1 className="font-serif text-4xl text-[#2e2026]">
        25 Aralık Kontrol Merkezi
      </h1>

      {actionMsg && (
        <div className="rounded-xl border border-[#487a60]/35 bg-[#eef7f2] px-4 py-3 text-sm text-[#487a60]">
          {actionMsg}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-[#b84a5e]/35 bg-[#fdf0f3] px-4 py-3 text-sm text-[#b84a5e]">
          {error}
        </div>
      )}

      {/* Visits & Active Time Spent */}
      <section className="rounded-2xl border border-[#ead9dd] bg-[#fffdfb] p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl text-[#b85d76]">
            Ziyaretler ve Geçirilen Süre
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleIgnoreDevice}
              className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                ignoreThisDevice
                  ? "border-[#487a60]/40 bg-[#eef7f2] text-[#487a60]"
                  : "border-[#e5cfd5] bg-[#fdf9f6] text-[#6c545d] hover:border-[#b85d76]"
              }`}
            >
              {ignoreThisDevice
                ? "Bu cihaz gizli (loglanmıyor)"
                : "Bu cihazı loglama"}
            </button>
            {((state.visits && state.visits.length > 0) ||
              state.events.length > 0) && (
              <button
                type="button"
                onClick={() => runAction("reset_visits")}
                className="inline-flex items-center gap-1.5 text-xs text-[#6c545d] hover:text-[#b84a5e]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Ziyaretleri temizle</span>
              </button>
            )}
          </div>
        </div>

        {!state.visits || state.visits.length === 0 ? (
          <p className="text-sm text-[#6c545d]">
            Henüz kayıtlı ziyaret yok.
          </p>
        ) : (
          <div className="space-y-3">
            {[...state.visits]
              .sort(
                (a, b) =>
                  new Date(b.lastSeenAt).getTime() -
                  new Date(a.lastSeenAt).getTime()
              )
              .map((v) => (
                <div
                  key={v.id}
                  className="rounded-xl border border-[#eedee2] bg-[#fdf9f6] p-4 space-y-2 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-[#2e2026]">
                      {v.device}
                      {v.city ? ` · ${v.city}` : ""}
                      {v.ipMasked ? (
                        <span className="ml-1.5 font-normal text-xs text-[#876d76] tabular-nums">
                          ({v.ipMasked})
                        </span>
                      ) : null}
                      {" · "}
                      <span className="text-[#b85d76] tabular-nums">
                        {formatDuration(v.durationSeconds)}
                      </span>
                      {v.visitCount && v.visitCount > 1 ? (
                        <span className="ml-2 rounded-full bg-[#f5e3e8] px-2 py-0.5 text-[11px] font-medium text-[#b85d76] tabular-nums">
                          {v.visitCount} giriş
                        </span>
                      ) : null}
                    </span>
                    <span className="text-xs text-[#876d76] tabular-nums">
                      Son: {new Date(v.lastSeenAt).toLocaleString("tr-TR")}
                    </span>
                  </div>
                  {v.steps.length > 0 && (
                    <p className="text-xs text-[#6c545d]">
                      Gezdikleri: {v.steps.join(" → ")}
                    </p>
                  )}
                </div>
              ))}
          </div>
        )}
      </section>

      {/* Donation Status & Receipt Upload */}
      <section className="rounded-2xl border border-[#ead9dd] bg-[#fffdfb] p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-serif text-2xl text-[#b85d76]">Bağış Durumu</h2>
          {state.donation && (
            <button
              type="button"
              onClick={() => runAction("reset_donation")}
              className="inline-flex items-center gap-1.5 text-xs text-[#6c545d] hover:text-[#b84a5e]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Seçimi sıfırla</span>
            </button>
          )}
        </div>

        {!state.donation ? (
          <p className="text-sm text-[#6c545d]">
            Henüz bir bağış seçimi yapılmadı.
          </p>
        ) : (
          <div className="space-y-5">
            <div className="rounded-xl border border-[#eedee2] bg-[#fdf9f6] p-4 space-y-1.5 text-sm">
              <p className="font-medium text-[#2e2026]">
                {state.donation.organization} · {state.donation.causeTitle}
              </p>
              <p className="text-[#6c545d] tabular-nums">
                Kod: {state.donation.certificateCode} · Durum:{" "}
                {state.donation.status === "fulfilled"
                  ? "Tamamlandı"
                  : "Bekliyor"}
              </p>
              {state.donation.noteFromHer && (
                <p className="pt-2 text-[#b85d76]">
                  Petek&apos;in notu: &ldquo;{state.donation.noteFromHer}&rdquo;
                </p>
              )}
            </div>

            <div className="space-y-3">
              <label
                htmlFor="receipt-note"
                className="block text-sm text-[#6c545d]"
              >
                Bağışı tamamladıktan sonra görünecek notun
              </label>
              <input
                id="receipt-note"
                type="text"
                value={receiptNote}
                onChange={(e) => setReceiptNote(e.target.value)}
                placeholder="Örn: Fidanların adına dikildi, resmi sertifikan aşağıda."
                className="w-full rounded-xl border border-[#e5cfd5] bg-[#fdf9f6] px-4 py-3 text-sm text-[#2e2026] placeholder:text-[#a28b93] focus:border-[#b85d76] focus:outline-none"
              />
            </div>

            <div className="space-y-3">
              <label
                htmlFor="receipt-file"
                className="block text-sm text-[#6c545d]"
              >
                Dekont veya kurum sertifikası görseli (PNG / JPG)
              </label>
              <label
                htmlFor="receipt-file"
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#dbb8c3] bg-[#fdf9f6] p-5 text-sm text-[#6c545d] hover:border-[#b85d76]"
              >
                <Upload className="h-4 w-4 text-[#b85d76]" />
                <span>Görsel seçmek için tıkla</span>
                <input
                  id="receipt-file"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {(receiptPreview || state.donation.receiptImageData) && (
                <div className="overflow-hidden rounded-xl border border-[#e6d1d7] bg-[#fdf9f6]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={receiptPreview || state.donation.receiptImageData}
                    alt="Dekont önizleme"
                    className="max-h-72 w-full object-contain"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => runAction("fulfill")}
              className="inline-flex items-center gap-2 rounded-full bg-[#b85d76] px-6 py-2.5 text-sm font-medium text-[#fffdfb] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Bağışı Tamamlandı Olarak Yayınla</span>
            </button>
          </div>
        )}
      </section>

      {/* 2027 Capsule */}
      <section className="rounded-2xl border border-[#ead9dd] bg-[#fffdfb] p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-serif text-2xl text-[#b85d76]">
            2027 Zaman Kapsülü Notu
          </h2>
          {state.capsule && (
            <button
              type="button"
              onClick={() => runAction("reset_capsule")}
              className="inline-flex items-center gap-1.5 text-xs text-[#6c545d] hover:text-[#b84a5e]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Kapsülü sıfırla</span>
            </button>
          )}
        </div>

        {!state.capsule ? (
          <p className="text-sm text-[#6c545d]">
            Henüz zaman kapsülüne not bırakılmadı.
          </p>
        ) : (
          <div className="rounded-xl border border-[#eedee2] bg-[#fdf9f6] p-4 space-y-2">
            <p className="text-sm text-[#2e2026] whitespace-pre-wrap leading-relaxed">
              {state.capsule.wishText}
            </p>
            <p className="text-xs text-[#876d76] tabular-nums">
              Mühürlendi:{" "}
              {new Date(state.capsule.sealedAt).toLocaleString("tr-TR")}
            </p>
          </div>
        )}
      </section>

      {/* Recent Events */}
      <section className="rounded-2xl border border-[#ead9dd] bg-[#fffdfb] p-6 shadow-xs space-y-4">
        <h2 className="font-serif text-2xl text-[#b85d76]">Son Aktiviteler</h2>
        {state.events.length === 0 ? (
          <p className="text-sm text-[#6c545d]">Henüz kayıtlı hareket yok.</p>
        ) : (
          <ul className="space-y-2.5 text-sm">
            {[...state.events].reverse().map((ev, i) => (
              <li
                key={`${ev.timestamp}-${i}`}
                className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#f2e4e8] pb-2"
              >
                <span className="text-[#2e2026]">{ev.detail || ev.type}</span>
                <span className="text-xs text-[#876d76] tabular-nums">
                  {new Date(ev.timestamp).toLocaleString("tr-TR")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
