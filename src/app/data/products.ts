import { GRC_SITE } from "./grc360";

/**
 * Strativu ekosisteminin məhsulları. Siyahı buradan oxunur:
 *   - /products → bütün kartlar (+ "More to come" kartı)
 *   - Ana səhifə → "Products in the ecosystem" (eyni kartlar, kompakt)
 *
 * Kart quruluşu (Website Blueprint v2): ad, status, bir cümləlik təsvir, link.
 * Yeni məhsul üçün siyahıya bir obyekt əlavə etmək kifayətdir:
 *   name       → məhsulun adı ("GRC360"); saytda "[Product] by Strativu" formulu ilə təqdim olunur
 *   status     → faktiki vəziyyət: "Available", "Early access", "Planned" …
 *   statusNote → statusun yanında kiçik qeyd (istəyə görə), məs. "Opens Q1 2027"
 *   summary    → bir cümlə: hansı problemi həll edir
 *   to         → saytdakı səhifə (eyni tabda açılır, "Learn more →")
 *   href       → məhsulun ÖZ saytı (yeni tabda açılır, "Visit <name> ↗") — `to` əvəzinə bir sətir dəyişiklik:
 *                  to: "/products/grc360"   →   href: "https://grc360.example"
 *   linkLabel  → link mətni (yoxdursa: to → "Learn more", href → "Visit <name>")
 *   arrow      → false: link mətnindən sonra ox göstərilmir (məs. "Coming soon")
 *   mark       → məhsulun loqosu (public/ qovluğunda), kartda göstərilir (istəyə görə)
 *   color      → məhsulun öz rəngi (kartın üst xətti və status nöqtəsi)
 *   featured   → true: böyük kart, tam endə, ekran görüntüsü ilə (siyahıda birinci göstərilir)
 *   site       → məhsulun öz saytı (`to` olanda: qısa səhifəyə əlavə kiçik link)
 *   image      → kartdakı və ana səhifədəki şəkil: məhsulun real ekranlarından yığılıb (1600×1000 və 1000×625 WebP)
 *   facts      → böyük kartda qısa faktlar (yalnız yoxlanılmış faktlar)
 */
export type Product = {
  name: string;
  status: string;
  statusNote?: string;
  summary: string;
  to?: string;
  href?: string;
  linkLabel?: string;
  arrow?: boolean;
  mark?: { src: string; width: number; height: number };
  color?: string;
  featured?: boolean;
  /** Məhsulun öz saytı: ana səhifədəki siyahıda əsas düymənin yanında görünür. */
  site?: string;
  image?: { alt: string; src: string; srcSmall: string };
  facts?: string[];
  /** Azərbaycanca mətnlər (/az səhifələri). Olmayan sahə ingiliscə qalır. */
  az?: { name?: string; status?: string; statusNote?: string; summary?: string; href?: string; site?: string; linkLabel?: string; facts?: string[]; imageAlt?: string };
};

/** public/projects/<slug>/set-1600.webp və set-1000.webp */
const set = (slug: string, alt: string) => ({ src: `/projects/${slug}/set-1600.webp`, srcSmall: `/projects/${slug}/set-1000.webp`, alt });

export const products: Product[] = [
  {
    name: "GRC360",
    status: "Early access",
    statusNote: "Opens January 2027",
    summary: "Risk, compliance and audit in one platform, on your own servers.",
    // Kart əvvəlcə /products/grc360 səhifəsini açır, oradan GRC360-ın öz saytına keçid var.
    to: "/products/grc360",
    site: GRC_SITE.en,
    mark: { src: "/projects/grc360/grc360-mark-40.webp", width: 40, height: 40 },
    color: "#1A93AE",
    featured: true,
    image: set("grc360", "GRC360 screens: the Command Center with an asset-risk heat map and compliance status."),
    facts: ["12 modules", "Azerbaijani and English", "On your servers or hosted"],
    az: {
      site: GRC_SITE.az,
      status: "Erkən giriş",
      statusNote: "2027-ci ilin yanvarında açılır",
      summary: "Risk, uyğunluq və audit bir platformada, öz serverlərinizdə.",
      facts: ["12 modul", "Azərbaycan və ingilis dilində", "Öz serverinizdə və ya hostinqdə"],
      imageAlt: "GRC360 ekranları: aktiv risklərinin istilik xəritəsi olan Command Center və uyğunluq vəziyyəti.",
    },
  },
  {
    // Qısa səhifə: /products/hackos (data/productPages.ts), oradan öz saytına. Rəqəm hack-os.app-dakı canlı sayğacdandır (26.11.2026).
    name: "HackOS",
    status: "Live",
    statusNote: "213 participants so far · Nov 2026",
    summary: "Hackathon management: registration, teams, judging, results and certificates in one system.",
    to: "/products/hackos",
    site: "https://www.hack-os.app",
    image: set("hackos", "HackOS screens: a hackathon dashboard, a leaderboard and event figures."),
    mark: { src: "/projects/hackos/mark.svg", width: 40, height: 40 },
    color: "#EA3635",
    az: {
      status: "Canlı",
      statusNote: "İndiyə qədər 213 iştirakçı · noyabr 2026",
      summary: "Hakaton idarəetməsi: qeydiyyat, komandalar, münsiflik, nəticələr və sertifikatlar bir sistemdə.",
      imageAlt: "HackOS ekranları: hakaton paneli, reytinq cədvəli və tədbirin rəqəmləri.",
    },
  },
  {
    // Qısa səhifə: /products/uniaz (data/productPages.ts), oradan uniaz.info-ya. Mənbə: UNIAZ-Team/uniaz-info-front; istifadəçi sayı komandadan.
    name: "UniAz",
    status: "Live",
    statusNote: "70,000+ users reached",
    summary: "Helps applicants in Azerbaijan work out their exam score and choose a university and a major by the numbers.",
    to: "/products/uniaz",
    site: "https://uniaz.info",
    mark: { src: "/projects/uniaz/mark.svg", width: 40, height: 40 },
    color: "#3157D5",
    image: set("uniaz", "UniAz screens: the home page, the list of specialty groups and a calculated exam score."),
    az: {
      status: "Canlı",
      statusNote: "70 000+ istifadəçi",
      summary: "Abituriyentə balını hesablamağa, universitet və ixtisası rəqəmlərə baxıb seçməyə kömək edir.",
      imageAlt: "UniAz ekranları: ana səhifə, ixtisas qruplarının siyahısı və hesablanmış imtahan balı.",
    },
  },
  {
    name: "Argos",
    status: "In testing",
    summary: "Employees keep using ChatGPT. Argos masks personal data before it is sent and puts it back in the answer.",
    // Səhifə: src/app/pages/Argos.tsx (əvvəlki adı AI Proxy / Cipher). Faktlar Argos komandasından, 24.12.2026. "Pilot" və "MVP" yazılmır.
    to: "/products/argos",
    image: set("argos", "Argos screens: a message with sensitive data, the masked version and the chat."),
    mark: { src: "/projects/argos/mark-80.webp", width: 40, height: 40 },
    color: "#1E6FF1",
    az: {
      status: "Sınaq mərhələsində",
      summary: "İşçilər ChatGPT-dən istifadə etməyə davam edir. Argos şəxsi məlumatı göndərilməzdən əvvəl maskalayır, cavabda yerinə qaytarır.",
      imageAlt: "Argos ekranları: həssas məlumatlı mesaj, onun maskalanmış variantı və çat.",
    },
  },
];

/** Siyahının sonundakı "More to come" kartı (status yoxdur). */
export const moreToCome: Product = {
  name: "More to come",
  status: "",
  summary: "We're always exploring the next problem, in any market.",
  to: "/contact?topic=Other",
  linkLabel: "Suggest a problem",
  az: { name: "Daha çoxu yolda", summary: "Hər bazarda növbəti problemi axtarırıq.", linkLabel: "Problem təklif edin" },
};

/** Məhsulun mətnləri seçilmiş dildə (az sahəsi olmayanlar ingiliscə qalır). */
export function localizeProduct(p: Product, lang: "en" | "az"): Product {
  if (lang !== "az" || !p.az) return p;
  const a = p.az;
  return {
    ...p,
    name: a.name ?? p.name,
    status: a.status ?? p.status,
    statusNote: a.statusNote ?? p.statusNote,
    summary: a.summary ?? p.summary,
    href: a.href ?? p.href,
    site: a.site ?? p.site,
    linkLabel: a.linkLabel ?? p.linkLabel,
    facts: a.facts ?? p.facts,
    image: p.image && a.imageAlt ? { ...p.image, alt: a.imageAlt } : p.image,
  };
}

/** Kartın linki: daxili (`to`, eyni tab) və ya xarici (`href`, yeni tab, ↗). */
export function productLink(p: Product, lang: "en" | "az" = "en"): { label: string; to?: string; href?: string } {
  if (p.href) return { label: p.linkLabel ?? (lang === "az" ? `${p.name} saytı` : `Visit ${p.name}`), href: p.href };
  return { label: p.linkLabel ?? (lang === "az" ? "Ətraflı" : "Learn more"), to: p.to };
}
