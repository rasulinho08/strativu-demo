import { Btn, Duo, Eyebrow, PageHeader, Rows, Section } from "../components/site/primitives";
import { Reveal } from "../components/site/Reveal";
import { ProductBar } from "../components/site/ProductBar";
import { ProductClosing } from "../components/site/ProductOverview";
import { useLang, type Lang } from "../i18n";

/**
 * /products/argos — "Coming soon" page for Argos by Strativu (AI security proxy; formerly "AI Proxy" / Cipher).
 * Source: Strativuco/cipher (README, doc/plan/04-marketinq-plan.md). The product is in the design and architecture stage,
 * so this page says what it will do, with no dates and no claims of finished features (no "100%", no certifications).
 * Argos blue appears only on this page and its card.
 */

const BLUE = "#1E6FF1";
/** Argos blue as text: darker in light mode, lighter in dark mode, so it keeps ≥4.5:1 contrast (WCAG 1.4.3). */
const BLUE_TEXT = "text-[#1559C9] dark:text-[#7FAEFF]";
const MARK = "/projects/argos/mark-80.webp";
const CONTACT = "/contact?topic=Product%20inquiry";

type P = Record<Lang, string>;

const POINTS: { n: string; title: P; body: P; tags?: Record<Lang, string[]> }[] = [
  {
    n: "01",
    title: { en: "Sensitive data stays in", az: "Həssas məlumat içəridə qalır" },
    body: {
      en: "Personal data, secrets and source code are caught on the employee's device, before a prompt is sent to an AI tool.",
      az: "Şəxsi məlumatlar, gizli açarlar və mənbə kodu sorğu AI alətinə göndərilməzdən əvvəl, işçinin öz cihazında tutulur.",
    },
    tags: { en: ["Mask", "Redact", "Coach", "Block"], az: ["Maskala", "Redaktə et", "Xəbərdar et", "Blokla"] },
  },
  {
    n: "02",
    title: { en: "Your own AI, protected", az: "Öz AI-nız qorunur" },
    body: {
      en: "Prompt injection, jailbreaks and system-prompt theft are stopped at the gateway in front of your AI.",
      az: "Prompt injection, jailbreak və sistem promptunun oğurlanması AI-nızın qarşısındakı şlüzdə dayandırılır.",
    },
  },
  {
    n: "03",
    title: { en: "Your rules, your servers", az: "Sizin qaydalar, sizin serverlər" },
    body: {
      en: "Policies by role, team, AI provider and data type. In the cloud, on-premise or air-gapped.",
      az: "Rol, komanda, AI provayderi və məlumat növü üzrə siyasətlər. Buludda, on-premise və ya internetdən tam təcrid olunmuş.",
    },
  },
];

const HOW: { title: P; body: P }[] = [
  {
    title: { en: "On the device", az: "Cihazda" },
    body: {
      en: "Argos reads a prompt before it leaves the employee's computer and finds personal data, secrets and code in it.",
      az: "Argos sorğunu işçinin kompüterindən çıxmazdan əvvəl oxuyur və içindəki şəxsi məlumatları, gizli açarları və kodu tapır.",
    },
  },
  {
    title: { en: "By your policy", az: "Sizin siyasətinizlə" },
    body: {
      en: "Your rule decides what happens: mask it, redact it, warn the person, or block the prompt.",
      az: "Nə olacağını sizin qaydanız həll edir: maskalamaq, redaktə etmək, işçini xəbərdar etmək və ya sorğunu bloklamaq.",
    },
  },
  {
    title: { en: "At the gateway", az: "Şlüzdə" },
    body: {
      en: "In front of your own AI, Argos stops prompt injection and jailbreaks. One line to connect: base_url.",
      az: "Öz AI-nızın qarşısında Argos prompt injection və jailbreak cəhdlərini dayandırır. Qoşulmaq üçün bir sətir: base_url.",
    },
  },
  {
    title: { en: "Where it runs", az: "Harada işləyir" },
    body: {
      en: "In the cloud, on your own servers, or air-gapped for organisations that keep everything inside.",
      az: "Buludda, öz serverlərinizdə və ya hər şeyi içəridə saxlayan təşkilatlar üçün internetdən tam təcrid olunmuş halda.",
    },
  },
];

const WHO: { title: P; body: P }[] = [
  {
    title: { en: "Banks and finance", az: "Banklar və maliyyə" },
    body: {
      en: "Customer data and internal documents must not reach a public AI tool by accident.",
      az: "Müştəri məlumatları və daxili sənədlər təsadüfən ictimai AI alətinə düşməməlidir.",
    },
  },
  {
    title: { en: "Public bodies", az: "Dövlət qurumları" },
    body: {
      en: "AI at work, with the data and the rules kept in the country and on your own servers.",
      az: "İşdə AI, məlumat və qaydalar isə ölkədə və öz serverlərinizdə qalır.",
    },
  },
  {
    title: { en: "Companies building on AI", az: "AI üzərində qurulan şirkətlər" },
    body: {
      en: "Your own assistant or AI feature, protected from prompt attacks before they reach the model.",
      az: "Öz assistentiniz və ya AI funksiyanız prompt hücumlarından modelə çatmazdan əvvəl qorunur.",
    },
  },
];

/** Your people → Argos → AI tools: where it sits, in one line. */
function Flow() {
  const az = useLang() === "az";
  const node = "rounded-[var(--r-md)] border border-line bg-surface px-4 py-3 text-center font-mono text-[12.5px] text-ink-2 whitespace-nowrap";
  // Phones: a vertical chain (no horizontal scrolling); from sm: one row.
  const line = "self-center h-6 w-px border-l border-dashed sm:h-px sm:w-auto sm:min-w-6 sm:flex-1 sm:border-l-0 sm:border-t";
  return (
    <figure
      aria-label={
        az
          ? "Argos işçiləriniz ilə istifadə etdikləri AI alətləri arasında və öz AI-nızın qarşısında dayanır."
          : "Argos sits between your people and the AI tools they use, and in front of your own AI."
      }
      className="flex flex-col items-stretch sm:flex-row sm:items-center"
    >
      <span className={node}>{az ? "İşçiləriniz" : "Your people"}</span>
      <span aria-hidden className={line} style={{ borderColor: BLUE }} />
      <span
        className={`inline-flex items-center justify-center gap-2 rounded-[var(--r-md)] border px-4 py-3 font-mono text-[12.5px] font-semibold whitespace-nowrap ${BLUE_TEXT}`}
        style={{ borderColor: `color-mix(in srgb, ${BLUE} 45%, transparent)`, background: `color-mix(in srgb, ${BLUE} 10%, var(--surface))` }}
      >
        <img src={MARK} width={18} height={18} alt="" className="h-[18px] w-[18px] rounded-[5px]" />
        Argos
      </span>
      <span aria-hidden className={line} style={{ borderColor: BLUE }} />
      <span className={node}>{az ? "AI alətləri · sizin AI" : "AI tools · your AI"}</span>
    </figure>
  );
}

export function Argos() {
  const lang = useLang();
  const az = lang === "az";
  return (
    <>
      <PageHeader
        top={<ProductBar name="Argos" mark={MARK} home="/products/argos" />}
        eyebrow={
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: BLUE }} />
            {az ? "Tezliklə" : "Coming soon"}
          </span>
        }
        title={
          <>
            {az ? "İşdə AI-dan istifadə edin." : "Use AI at work."}{" "}
            <span className={BLUE_TEXT}>{az ? "Məlumatınız içəridə qalsın." : "Keep your data in."}</span>
          </>
        }
        lead={
          az
            ? "Argos by Strativu şirkətiniz ilə AI arasında təhlükəsizlik qatıdır. AI alətlərinə nəyin çıxdığını və öz AI-nıza nəyin gəldiyini zərər verməzdən əvvəl yoxlayır."
            : "Argos by Strativu is a security layer between your company and AI. It checks what goes out to AI tools, and what comes in to your own AI, before it does harm."
        }
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-4">
          <Btn to={CONTACT} size="lg">
            {az ? "Hazır olanda xəbər verin" : "Tell me when it’s ready"}
          </Btn>
          <Btn to={CONTACT} size="lg" variant="secondary">
            {az ? "Bizimlə əlaqə" : "Contact us"}
          </Btn>
        </div>
      </PageHeader>

      {/* 1 · The mark and where it sits */}
      <Section className="pt-0 md:pt-4">
        <div className="grid grid-cols-1 items-center gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <Reveal>
            <div
              className="mx-auto w-[min(60vw,280px)] overflow-hidden rounded-[22%] shadow-[0_30px_80px_-30px_rgba(30,111,241,0.65)]"
              style={{ aspectRatio: "1 / 1" }}
            >
              <img src="/projects/argos/mark-512.webp" width={512} height={512} alt="Argos" className="block h-full w-full" />
            </div>
          </Reveal>
          <Reveal delay={0.06}>
            <Eyebrow>{az ? "Harada dayanır" : "Where it sits"}</Eyebrow>
            <h2 className="t-h2 max-w-[20ch] text-ink">{az ? "İnsanlarınız ilə AI arasında." : "Between your people and AI."}</h2>
            <p className="mt-5 max-w-[52ch] text-[17px] leading-[1.65] text-ink-2">
              {az
                ? "İşçilər artıq hər gün AI alətlərindən istifadə edir. Argos onlarla bu alətlər arasında, həm də öz AI-nızın qarşısında dayanır ki, AI işləsin, məlumat isə içəridə qalsın."
                : "People already use AI tools every day. Argos sits between them and those tools, and in front of your own AI, so the AI keeps working and the data stays in."}
            </p>
            <div className="mt-10">
              <Flow />
            </div>
          </Reveal>
        </div>
      </Section>

      {/* 2 · What it does */}
      <Section className="pt-0 md:pt-0">
        <Reveal>
          <Eyebrow>{az ? "Nə edir" : "What it does"}</Eyebrow>
          <h2 className="t-h2 max-w-[22ch] text-ink">{az ? "Üç işi bir qatda." : "Three jobs, one layer."}</h2>
        </Reveal>
        <ul className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {POINTS.map((p, i) => (
            <Reveal as="li" key={p.n} delay={i * 0.06} className="min-w-0">
              <article className="relative h-full overflow-hidden rounded-[var(--r-xl)] border border-line bg-surface p-6 md:p-8">
                <span aria-hidden className="absolute inset-x-0 top-0 h-[3px]" style={{ background: BLUE, opacity: 0.85 }} />
                <span className={`font-mono text-[12px] ${BLUE_TEXT}`}>{p.n}</span>
                <h3 className="t-h3 mt-5 text-ink">{p.title[lang]}</h3>
                <p className="mt-3 text-[16px] leading-[1.6] text-ink-2">{p.body[lang]}</p>
                {p.tags && (
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {p.tags[lang].map((t) => (
                      <li key={t} className="rounded-full border border-line px-3 py-1 font-mono text-[12px] text-ink-2">
                        {t}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            </Reveal>
          ))}
        </ul>
      </Section>

      {/* 3 · How it works */}
      <Section className="pt-0 md:pt-0">
        <Duo
          head={
            <Reveal>
              <Eyebrow>{az ? "Necə işləyir" : "How it works"}</Eyebrow>
              <h2 className="t-h2 max-w-[16ch] text-ink">{az ? "Sorğudan cavaba qədər." : "From prompt to answer."}</h2>
            </Reveal>
          }
        >
          <Rows headingLevel={3} items={HOW.map((h, i) => ({ n: String(i + 1).padStart(2, "0"), title: h.title[lang], body: h.body[lang] }))} />
        </Duo>
      </Section>

      {/* 4 · Who it is for */}
      <Section className="pt-0 md:pt-0">
        <Duo
          head={
            <Reveal>
              <Eyebrow>{az ? "Kimlər üçün" : "Who it’s for"}</Eyebrow>
              <h2 className="t-h2 max-w-[18ch] text-ink">{az ? "İşçiləri artıq AI işlədən təşkilatlar." : "Organisations whose people already use AI."}</h2>
            </Reveal>
          }
        >
          <Rows headingLevel={3} items={WHO.map((w) => ({ title: w.title[lang], body: w.body[lang] }))} />
        </Duo>
      </Section>

      {/* 5 · Closing */}
      <ProductClosing
        title={az ? "Argos tezliklə." : "Argos is coming soon."}
        body={
          az
            ? "Argos hazırda dizayn olunur. İlk xəbər tutmaq istəyirsiniz, ya da eşitməli olduğumuz bir ehtiyacınız var? Bizə yazın."
            : "Argos is being designed now. Want to know first, or have a use case we should hear? Write to us."
        }
      >
        <Btn to={CONTACT} size="lg">
          {az ? "Hazır olanda xəbər verin" : "Tell me when it’s ready"}
        </Btn>
      </ProductClosing>
    </>
  );
}
