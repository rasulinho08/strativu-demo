/**
 * Short product pages on strativu.com for products that have their own website (HackOS).
 * Each page: what it is, one picture (or the product film once it is ready), four points, a few figures, and the way
 * to the product's own site, where every detail lives. GRC360 has its own page (pages/Grc360.tsx).
 *
 * Film: when the product's team delivers the film, add `film: { src, webm?, poster }` (files in public/projects/<slug>/);
 * the page shows the film instead of the picture.
 * Figures: only numbers the product shows publicly or Strativu has confirmed, with the date in `figuresNote`.
 */
type Pair = { en: string; az: string };

export type ProductPageData = {
  slug: "hackos" | "uniaz";
  name: string;
  mark: string;
  site: string;
  status: Pair;
  title: Pair;
  lead: Pair;
  image: { src: string; srcSmall: string; width: number; height: number; alt: Pair };
  film?: { src: string; webm?: string; poster: string };
  points: { title: Pair; body: Pair }[];
  figures: { value: string; valueAz?: string; label: Pair }[];
  figuresNote: Pair;
  /** Extra line under the figures (who uses it), optional. */
  usedBy?: Pair;
  primary: { label: Pair; href: string };
  secondary?: { label: Pair; href: string };
};

export const productPagePath = (slug: ProductPageData["slug"]) => `/products/${slug}`;

export const productPages: ProductPageData[] = [
  {
    slug: "hackos",
    name: "HackOS",
    mark: "/projects/hackos/mark.svg",
    site: "https://www.hack-os.app",
    status: { en: "Live", az: "Canlı" },
    title: { en: "Hackathons, run from one system.", az: "Hakatonlar, bir sistemdən idarə olunur." },
    lead: {
      en: "HackOS by Strativu brings registration, teams, mentors, judging, results and certificates into one platform, instead of six spreadsheets and a group chat. Organisers, judges, mentors, participants and volunteers each work in their own view of the same event.",
      az: "HackOS by Strativu qeydiyyatı, komandaları, mentorları, münsifliyi, nəticələri və sertifikatları altı cədvəl və bir qrup çatı əvəzinə bir platformada birləşdirir. Təşkilatçılar, münsiflər, mentorlar, iştirakçılar və könüllülər eyni tədbirin hər biri öz görünüşündə işləyir.",
    },
    image: {
      src: "/projects/hackos/set-1600.webp",
      srcSmall: "/projects/hackos/set-1000.webp",
      width: 1600,
      height: 1000,
      alt: {
        en: "HackOS screens: a hackathon dashboard, a leaderboard and event figures.",
        az: "HackOS ekranları: hakaton paneli, reytinq cədvəli və tədbirin rəqəmləri.",
      },
    },
    points: [
      {
        title: { en: "Registration and teams", az: "Qeydiyyat və komandalar" },
        body: {
          en: "A public event page with its own form, approvals, join codes and team limits.",
          az: "Öz formu, təsdiqləri, qoşulma kodları və komanda limitləri olan ictimai tədbir səhifəsi.",
        },
      },
      {
        title: { en: "Judging", az: "Münsiflik" },
        body: {
          en: "Weighted criteria, judge assignment and blind scoring.",
          az: "Çəkili meyarlar, münsiflərin təyini və anonim qiymətləndirmə.",
        },
      },
      {
        title: { en: "Results and certificates", az: "Nəticələr və sertifikatlar" },
        body: {
          en: "Publish the results and send PDF certificates anyone can verify.",
          az: "Nəticələri dərc edin və hər kəsin yoxlaya biləcəyi PDF sertifikatlar göndərin.",
        },
      },
      {
        title: { en: "Communication", az: "Ünsiyyət" },
        body: {
          en: "Announcements by e-mail and Telegram, an event chat and a mentor help queue.",
          az: "E-poçt və Telegram ilə elanlar, tədbir çatı və mentor köməyi növbəsi.",
        },
      },
    ],
    figures: [
      { value: "2", label: { en: "events run", az: "keçirilmiş tədbir" } },
      { value: "213", label: { en: "participants registered", az: "qeydiyyatdan keçmiş iştirakçı" } },
      { value: "38", label: { en: "teams formed", az: "yaranmış komanda" } },
      { value: "37", label: { en: "projects submitted", az: "təqdim olunmuş layihə" } },
    ],
    figuresNote: { en: "From the live counter on hack-os.app, November 2026.", az: "hack-os.app-dakı canlı sayğacdan, noyabr 2026." },
    usedBy: {
      en: "Used at AZCON Future Tech 2026 and at Holberton School Azerbaijan.",
      az: "AZCON Future Tech 2026-da və Holberton School Azerbaijan-da istifadə olunub.",
    },
    primary: { label: { en: "Visit HackOS", az: "HackOS saytı" }, href: "https://www.hack-os.app" },
    secondary: { label: { en: "Plans and prices", az: "Planlar və qiymətlər" }, href: "https://www.hack-os.app/pricing" },
  },
  {
    // Facts from the UniAz front-end repo (UNIAZ-Team/uniaz-info-front); the user count is the team's own figure.
    slug: "uniaz",
    name: "UniAz",
    mark: "/projects/uniaz/mark.svg",
    site: "https://uniaz.info",
    status: { en: "Live", az: "Canlı" },
    title: { en: "Choose a university by the numbers.", az: "Universiteti rəqəmlərlə seç." },
    lead: {
      en: "UniAz helps applicants in Azerbaijan plan the step after the exam: work out the score, see what each specialty group involves, and compare the result with passing scores from earlier years. The site is in Azerbaijani and free to use.",
      az: "UniAz abituriyentə imtahandan sonrakı addımı planlaşdırmağa kömək edir: balını hesabla, ixtisas qrupunu tanı, nəticəni əvvəlki illərin keçid balları ilə müqayisə et. Bütün alətlər ödənişsizdir.",
    },
    image: {
      src: "/projects/uniaz/set-1600.webp",
      srcSmall: "/projects/uniaz/set-1000.webp",
      width: 1600,
      height: 1000,
      alt: {
        en: "UniAz screens: the home page, the list of specialty groups and a calculated exam score.",
        az: "UniAz ekranları: ana səhifə, ixtisas qruplarının siyahısı və hesablanmış imtahan balı.",
      },
    },
    points: [
      {
        title: { en: "Exam score calculator", az: "DİM bal hesablama" },
        body: {
          en: "Enter your answers and get the school-leaving and admission scores, subject by subject.",
          az: "Cavablarını yaz, buraxılış və qəbul balını fənn-fənn gör.",
        },
      },
      {
        title: { en: "University choice", az: "Universitet seçimi" },
        body: {
          en: "Compare your score with passing scores by group, teaching language and state-funded or paid places.",
          az: "Balını qrup, bölmə dili, dövlət sifarişi və ya ödənişli yerlər üzrə keçid balları ilə müqayisə et.",
        },
      },
      {
        title: { en: "Specialty groups", az: "İxtisas qrupları" },
        body: {
          en: "Subjects, weights, subgroups and majors of all five groups, explained in one place.",
          az: "Beş qrupun hamısı bir yerdə: fənlər, əmsallar, alt qruplar və ixtisaslar.",
        },
      },
      {
        title: { en: "For students too", az: "Tələbələr üçün də" },
        body: {
          en: "A grade-average (ÜOMG) calculator and a page of opportunities to apply for.",
          az: "ÜOMG kalkulyatoru və müraciət etmək üçün imkanlar səhifəsi.",
        },
      },
    ],
    figures: [
      { value: "70,000+", valueAz: "70 000+", label: { en: "users reached", az: "istifadəçi" } },
      { value: "5", label: { en: "specialty groups covered", az: "ixtisas qrupu" } },
      { value: "0 ₼", label: { en: "for every tool", az: "bütün alətlər üçün" } },
    ],
    figuresNote: {
      en: "User count from the UniAz team. UniAz is independent: its results are estimates, and official admission is run by the State Examination Center (DİM).",
      az: "İstifadəçi sayı UniAz komandasının məlumatıdır. UniAz müstəqildir: hesablamalar proqnozdur, rəsmi qəbulu DİM aparır.",
    },
    primary: { label: { en: "Visit UniAz", az: "UniAz saytı" }, href: "https://uniaz.info" },
  },
];
