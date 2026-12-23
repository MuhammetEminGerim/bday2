# Petek 2026: Uygulama Planı (diğer modeller için)

> Bu dosyayı baştan sona oku. Adımları **sırayla** yap ve her adımın sonundaki kontrolü geçmeden sonrakine geçme.
> Windows PowerShell kullanılıyor: `npm` yerine `npm.cmd`, `&&` yerine `;` yaz.
> Proje klasörü: `C:\Users\Emin\.gemini\antigravity\scratch\petek-2026` (Next.js 16, React 19, Tailwind v4, TypeScript).

## 0. Amaç ve tasarım ilkesi

25 Aralık doğum günü sürprizi. Geçen seneki site (https://bday-fawn-nine.vercel.app/) zarf → daktilo mektup → sürpriz akışıyla çok sevildi.

**En önemli kural:** Bu bir web sitesi değil, **sahne sahne ilerleyen bir deneyim**.
- Menü yok, footer yok, "Yönetim" linki yok, alt alta bölümler yok.
- Ekranda her an **tek bir sahne** olur. Sahne değişince eski sahne kaybolur, yenisi yumuşakça belirir.
- Tema: aydınlık fildişi kağıt (`#fdf9f6`), suluboya sakura, gül kurusu vurgu (`#b85d76`), koyu mürdüm yazı (`#2e2026`), ikincil yazı `#6c545d`. Fontlar: Cormorant Garamond (serif, başlık/mektup) + Plus Jakarta Sans (gövde). İkisi `layout.tsx` içinde zaten tanımlı.
- Karanlık tema, neon, mor gökyüzü, astronomi haritası **kesinlikle yok**.

## 1. Mevcut durum (23 Aralık)

| Dosya | Durum |
|---|---|
| `src/components/BirthdayExperience.tsx` | Claude'un yazdığı yeni sahne akışı. **Derlenmiyor**, çünkü artık var olmayan `./SakuraWishBranch` dosyasını import ediyor. |
| `src/components/SakuraWishBranch.tsx` | **Silinmiş.** Yeniden oluşturulacak (Adım 2). |
| `src/config/birthday.ts` | İçinden `BRANCH_NOTES` silinmiş. Geri eklenecek (Adım 2). |
| `FlowerBouquetScene.tsx`, `FlowerBouquet.tsx`, `BouquetFallback.tsx`, `bouquet/geometry.ts` | DeepSeek ile eklendi, **çalışmıyor**. **Kullanma, import etme, silme.** Olduğu gibi kalsın. |
| `StarMapCanvas.tsx`, `DonationSection.tsx`, `src/lib/astronomy.ts` | Eski, artık kullanılmıyor. **Import etme, silme.** |
| `SakuraCanvas.tsx` | Çalışıyor (düşen sakura yaprakları). Kullanılıyor. |
| `AudioPlayer.tsx` | Çalışıyor. `public/music.mp3` varsa onu çalar, yoksa yumuşak bir synth melodisi. |
| `CertificateCard.tsx` | Çalışıyor. Canvas ile PNG sertifika üretiyor. |
| `TimeCapsuleSection.tsx` | Çalışıyor (2027 notu). |
| `Archive2025Modal.tsx` | Çalışıyor (geçen seneki gazete görseli). |
| `src/app/api/*`, `src/lib/storage.ts`, `src/lib/notify.ts`, `src/app/admin/page.tsx` | Backend ve admin paneli çalışıyor. **Dokunma.** |
| `public/sakura-hero.jpg`, `public/sakura-branch.jpg`, `public/archive-2025.jpg` | Görseller mevcut. |
| `src/app/globals.css` | `.stage-in`, `.tag-sway`, `.caret` animasyonları eklendi. Dokunma. |

**Dosya silmek yasak.** Kullanılmayan dosyalar dursun; import edilmedikleri sürece sorun çıkarmazlar.

## 2. Adım 1: Derlemeyi düzelt (zorunlu, en önce)

### 2a. `src/config/birthday.ts` dosyasına ekle (`DONATION_CAUSES` tanımının hemen üstüne)

```ts
export interface BranchNote {
  id: string;
  text: string;
  xPercent: number; // sakura-branch.jpg üzerindeki çiçeğin yatay konumu (%)
  yPercent: number; // dikey konumu (%)
}

export const BRANCH_NOTES: BranchNote[] = [
  { id: "n1", text: "Yeni yaşında yüzünden o güzel tebessüm hiç eksik olmasın.", xPercent: 11.5, yPercent: 59 },
  { id: "n2", text: "Koşturmacanın ortasında bile içini ısıtan küçük güzellikler hep seni bulsun.", xPercent: 29, yPercent: 41 },
  { id: "n3", text: "İyi ki yollarımız kesişmiş. Her fırsatta söylemesem de hep öyle hissediyorum.", xPercent: 36, yPercent: 72 },
  { id: "n4", text: "Aklından geçen ne kadar güzel dilek varsa bu yıl bir bir gerçek olsun.", xPercent: 52.5, yPercent: 58 },
  { id: "n5", text: "22. yaşın sana huzur, sağlık ve güzel anılar getirsin, Petek Hanım.", xPercent: 65, yPercent: 40 },
];
```

(Koordinatlar `sakura-branch.jpg` üzerindeki gerçek çiçeklere göre ölçüldü ve test edildi. Değiştirme.)

### 2b. `src/components/SakuraWishBranch.tsx` oluştur

Şartname:
- `"use client"`. Prop almaz: `export function SakuraWishBranch()`.
- Kapsayıcı: `relative mx-auto w-full max-w-4xl`. İçinde `aspect-video` (16:9) bir kutu, `next/image` ile `fill`, `src="/sakura-branch.jpg"`, `className="object-cover mix-blend-multiply"`, `sizes="(max-width:1024px) 100vw, 896px"`.
- Görselin kenarları sayfaya yumuşakça karışsın diye kutuya inline style ver:
  `maskImage` ve `WebkitMaskImage` = `"radial-gradient(ellipse 92% 88% at 45% 52%, black 78%, transparent 100%)"`.
- `BRANCH_NOTES` içindeki her not için, kutunun içinde `absolute` konumlu bir buton olsun: `left: xPercent%`, `top: yPercent%`, `-translate-x-1/2 -translate-y-1/2`, tıklama alanı 44x44 px.
  - Açılmamış çiçekte: arkada `animate-ping` yapan soluk pembe bir halka (`bg-[#e89ab0]/35`, `animationDuration: "2.8s"`) ve önde 28 px'lik beyaz yuvarlak içinde sıra numarası (1–5), çerçevesi `#b85d76`.
  - Açılmış çiçekte: halka yok, numara aynı.
  - Aktif (son tıklanan) çiçekte: dolgu `#b85d76`, yazı beyaz.
  - `aria-label`: `"{n}. dileği aç"`.
- State: `openedIds: string[]` ve `active: BranchNote | null`.
- Bir çiçeğe **ilk kez** tıklanınca `canvas-confetti` ile çiçeğin ekrandaki konumundan küçük bir patlama yap: `particleCount: 18, spread: 48, startVelocity: 22`, renkler `["#f6c4d2","#e89ab0","#fce6ec","#d9b47c"]`. Beşinci çiçek açılınca `particleCount: 48`. `prefers-reduced-motion` açıksa confetti olmasın.
- Görselin altında, ortalanmış not kartı: `max-w-xl rounded-2xl border border-[#ead9dd] bg-[#fffdfb]/92 px-6 py-6 text-center`.
  - Aktif not yoksa: `"Çiçeklere tek tek dokun, her birinde senin için bir dilek var."`
  - Aktif not varsa: notu serif italik 2xl puntoda tırnak içinde göster, altında küçük gri yazıyla `"{açılan} / 5 dilek açıldı"`. Beşi de açılınca bunun yerine `"Beşi de açıldı. İyi ki doğdun."` yaz.

### Kontrol 1
```
npm.cmd run lint; if ($LASTEXITCODE -eq 0) { npm.cmd run build }
```
Hatasız bitmeli. Lint şunları reddeder: effect içinde doğrudan `setState`, render sırasında `let` değişkeni yeniden atamak. Bunlardan kaçın.

## 3. Adım 2: Akışı tamamla ve cilala

`BirthdayExperience.tsx` içindeki sahne akışı zaten yazılı. Sırası şöyle:

```
seal → letter → branch → gift → certificate → capsule → end
```

1. **seal:** Ortada "Petek Hanım'a" başlığı ve CSS ile çizilmiş pembe zarf. Balmumu mühre ("Aç") tıklanınca kapak `rotateX(180deg)` ile açılıyor, müzik başlıyor, 900 ms sonra mektuba geçiliyor.
2. **letter:** Kağıt kart üzerinde daktilo efekti (32 ms/harf), köşesinde `sakura-branch.jpg`'den kırpılmış bir dal. Karta tıklayınca yazının tamamı anında görünüyor. Yazı bitince imza ve "Devam et" beliriyor.
3. **branch:** `SakuraWishBranch`.
4. **gift:** Dört bağış seçeneği, bir ipten sallanan hediye etiketleri olarak (`.tag-sway`). Seçince "Bunu seçiyorum" → `POST /api/choose`.
5. **certificate:** `CertificateCard` ve bağışın durumu.
6. **capsule:** `TimeCapsuleSection` ve "Şimdilik geç" seçeneği.
7. **end:** Büyük "İyi ki doğdun, Petek." yazısı, "Geçen seneyi hatırla" ve "Baştan izle".

Altta ilerleme noktaları, sağ üstte "Geçen sene" ve müzik butonu var.

Bu adımda yapılacak cilalar (sadece `BirthdayExperience.tsx` ve gerekirse `SakuraWishBranch.tsx`):

- [ ] **Zarfın içinde kart:** Mühür açılınca kapak açılırken zarfın içinden krem rengi bir kartın 40–60 px yukarı kaydığı görünsün (zarf gövdesinin arkasında, kapağın altında duran bir `div`; `translateY` ile 700 ms'de yükselsin). Mektuba geçiş bundan sonra olsun.
- [ ] **branch sahnesinde "Devam et":** En az 1 dilek açılmadan görünmesin (`opacity-0 pointer-events-none`). Bunun için `SakuraWishBranch`'e opsiyonel bir `onProgress?: (opened: number) => void` prop'u ekle. Çağrıyı effect içinden değil, tıklama handler'ından yap.
- [ ] **Mobil (390x844):** Hediye etiketleri 2 sütun. Hiçbir sahnede yatay taşma olmasın. Zarf `min(86vw, 460px)` genişliğinde kalsın. Mektup kartındaki dal görseli metnin üstüne binmesin; gerekirse mobilde `opacity-50` yap veya gizle.
- [ ] **Kaldığı yer:** Sayfa yenilenince baştan başlamak yerine son sahne `sessionStorage`'dan okunsun (`"petek-stage"` anahtarı). Okumayı `useState` başlangıç fonksiyonunda değil, mount sonrası bir `useEffect` içinde yap; lint kuralına takılmamak için `setTimeout(..., 0)` içinde `setStage` çağır.
- [ ] **Metin üslubu:** Samimi ve sade olsun. "Elevate", "deneyim", "seamless" gibi pazarlama dili, uzun tire (—) ve gereksiz sıfat yığını yok. Mektup metni `birthday.ts` içindeki `letterParagraphs`'ta duruyor; Emin onaylamadan değiştirme.

### Kontrol 2
- Lint ve build hatasız.
- `npm.cmd run start -- -p 3026` ile sunucuyu açıp tarayıcıda baştan sona tüm akışı gez (masaüstü 1280x800 ve mobil 390x844). Konsolda hata olmamalı (`/music.mp3` için 404 normal).
- Test sonunda `/admin` adresine git, şifre `petek2026`, **"Seçimi sıfırla" ve "Kapsülü sıfırla" butonlarına bas.** Petek siteyi temiz halde görmeli.

## 4. Adım 3: Yayın (Emin yapacak veya onayıyla)

1. GitHub'a yükle ve Vercel'e bağla (ya da `vercel` CLI ile deploy et).
2. Vercel → Storage → **Upstash Redis** ekle. Gerekli ortam değişkenleri otomatik gelir; bu olmadan seçimler kalıcı olmaz.
3. Ortam değişkenleri: `ADMIN_PASSWORD` (güçlü bir şifre) ve `DISCORD_WEBHOOK_URL` (ya da `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`). Örnekler `env.example` dosyasında.
4. İstenirse `public/music.mp3` olarak bir şarkı eklenir.
5. Canlı adreste akışı bir kez daha gez, sonra `/admin`'den sıfırla.

## 5. Yasaklar (özet)

- Dosya silme yok.
- Bouquet ve StarMap dosyalarını import etme.
- API, storage ve admin koduna dokunma.
- Menü, footer, uzun kaydırmalı sayfa düzenine geri dönme.
- Koyu tema yok.
- Yeni npm paketi ekleme (gerekenler zaten kurulu: `canvas-confetti`, `lucide-react`).
