export interface DonationCause {
  id: string;
  title: string;
  organization: string;
  tagline: string;
  description: string;
  impactDetail: string;
  accentColor: string;
  officialUrl: string;
}

export const BIRTHDAY_CONFIG = {
  recipientName: "Petek",
  recipientHonorific: "Petek Hanım",
  senderName: "Emin",
  birthDateIso: "2004-12-25T21:00:00+03:00",
  celebrationDateIso: "2026-12-25T00:00:00+03:00",
  nextCapsuleDateIso: "2027-12-25T00:00:00+03:00",
  ageTurning: 22,
  cityLabel: "İstanbul · 41.0°K, 28.9°D",
  latitude: 41.0082,
  longitude: 28.9784,
  letterParagraphs: [
    "Aradan bir yıl daha geçti ama seni düşündüğümde içimde oluşan o his hiç değişmedi. Hislerimi kelimelere dökmekte hâlâ pek iyi değilim, ama bu günü yine sessiz geçmek istemedim.",
    "Varlığın ve gülüşün, geçen yıl olduğu gibi hâlâ hayatımdaki en güzel detay. Seninle aynı zamana denk gelmek, hâlâ başıma gelen en zarif tesadüf.",
    "Yeni yaşında yolun hep güzelliklerle kesişsin; yüzünden o tebessüm hiç eksik olmasın. Bugün yüzüne ufak da olsa bir gülümseme bırakabildiysem ne mutlu bana.",
    "İyi ki doğdun, iyi ki varsın.",
  ],
  archive2025: {
    siteUrl: "https://bday-fawn-nine.vercel.app/",
    headline: "25 Aralık 2004 · Geçen Seneden Hatıra",
    caption:
      "Geçen sene mühürlü zarftan çıkan o gazete sayfası hâlâ burada duruyor.",
    imagePath: "/archive-2025.jpg",
  },
} as const;

export interface BranchNote {
  id: string;
  text: string;
  xPercent: number;
  yPercent: number;
}

export const BRANCH_NOTES: BranchNote[] = [
  { id: "n1", text: "Yeni yaşında yüzünden o güzel tebessüm hiç eksik olmasın.", xPercent: 11.5, yPercent: 59 },
  { id: "n2", text: "Koşturmacanın ortasında bile içini ısıtan küçük güzellikler hep seni bulsun.", xPercent: 29, yPercent: 41 },
  { id: "n3", text: "İyi ki yollarımız kesişmiş. Her fırsatta söylemesem de hep öyle hissediyorum.", xPercent: 36, yPercent: 72 },
  { id: "n4", text: "Aklından geçen ne kadar güzel dilek varsa bu yıl bir bir gerçek olsun.", xPercent: 52.5, yPercent: 58 },
  { id: "n5", text: "22. yaşın sana huzur, sağlık ve güzel anılar getirsin, Petek Hanım.", xPercent: 65, yPercent: 40 },
];

export const DONATION_CAUSES: DonationCause[] = [
  {
    id: "tema-fidan",
    title: "Adına Dikilecek Fidanlar",
    organization: "TEMA Vakfı",
    tagline: "Yıllar geçtikçe büyüyen canlı bir hatıra",
    description:
      "Senin adına dikilecek fidanlar bir yerlerde sessizce büyümeye devam etsin istersen.",
    impactDetail: "Adına fidan bağışı ve TEMA sertifikası",
    accentColor: "#487a60",
    officialUrl: "https://www.tema.org.tr/fidan-bagisi-secenekleri",
  },
  {
    id: "losev-umut",
    title: "Bir Çocuğun Gülüşüne Destek",
    organization: "LÖSEV",
    tagline: "Ufak bir umut, büyük bir tebessüm",
    description:
      "Bir çocuğun tedavisine ve yüzündeki tebessüme senin adınla küçük bir katkı olsun istersen.",
    impactDetail: "Adına LÖSEV destek sertifikası",
    accentColor: "#b85d76",
    officialUrl: "https://www.losev.org.tr/bagis",
  },
  {
    id: "egitim-isigi",
    title: "Bir Öğrencinin Yoluna Işık",
    organization: "TEGV / ÇYDD",
    tagline: "Okumak isteyen bir gence destek",
    description:
      "Hayallerinin peşinden giden bir öğrencinin eğitimine senin adınla omuz verelim istersen.",
    impactDetail: "Adına eğitim desteği sertifikası",
    accentColor: "#536e99",
    officialUrl: "https://tegv.org/bagis",
  },
  {
    id: "patili-dostlar",
    title: "Sokaktaki Patili Dostlara",
    organization: "HAÇİKO",
    tagline: "Aralık soğuğunda sıcak bir dokunuş",
    description:
      "Bu kış soğuğunda sokaktaki canlara mama ve tedavi desteği ulaştıralım istersen.",
    impactDetail: "Adına mama ve veteriner desteği",
    accentColor: "#a86258",
    officialUrl: "https://www.haciko.org.tr/bagis",
  },
];
