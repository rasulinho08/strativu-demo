import type { ReactNode } from "react";
import { Btn, Container, Duo, Eyebrow, PageHeader, Rows, Section } from "../components/site/primitives";
import { Reveal } from "../components/site/Reveal";
import { ProductBar } from "../components/site/ProductBar";
import { ProductClosing } from "../components/site/ProductOverview";
import { useLang, type Lang } from "../i18n";

/**
 * /products/argos (+ /az): Argos by Strativu, masking of personal data in ChatGPT (formerly "AI Proxy" / Cipher).
 * Facts confirmed by the Argos team, 24 December 2026. Rules for this page:
 *  - status is "In testing": not "pilot" or "MVP", no customers use it yet;
 *  - NOW and PLANNED stay apart, planned items carry no dates;
 *  - on-premise only: no cloud or air-gapped claims; no test figures; features are not presented as unique to Argos;
 *  - the FIN code is found only when the text around it names it, so the page says so.
 */

const BLUE = "#1E6FF1";
/** Argos blue as text: darker in light mode, lighter in dark mode, so it keeps ≥4.5:1 contrast (WCAG 1.4.3). */
const BLUE_TEXT = "text-[#1559C9] dark:text-[#7FAEFF]";
const DEMO = "/contact?topic=Argos%20demo";

type P = Record<Lang, string>;

/* ── One message on its way to ChatGPT and back. {braces} mark a value. Made-up names and numbers. ── */
const STEPS: { title: P; body: P; text: P; kind: "real" | "masked" | "restored" }[] = [
  {
    title: { en: "An employee writes as usual", az: "İşçi adi qaydada yazır" },
    body: { en: "In ChatGPT, in the browser.", az: "ChatGPT-də, brauzerdə." },
    text: {
      en: "Write a reply to {Aysel Karimova}. Her phone is {+994 50 000 11 22}, her e-mail is {aysel@example.com}.",
      az: "{Aysel Kərimova} üçün cavab məktubu yaz. Telefonu {+994 50 000 11 22}, e-poçtu {aysel@example.com}.",
    },
    kind: "real",
  },
  {
    title: { en: "ChatGPT gets the masked text", az: "ChatGPT maskalanmış mətni alır" },
    body: { en: "Argos replaces the values before the message is sent.", az: "Argos dəyərləri mesaj göndərilməzdən əvvəl əvəz edir." },
    text: {
      en: "Write a reply to {[PERSON_1]}. Her phone is {[PHONE_1]}, her e-mail is {[EMAIL_1]}.",
      az: "{[PERSON_1]} üçün cavab məktubu yaz. Telefonu {[PHONE_1]}, e-poçtu {[EMAIL_1]}.",
    },
    kind: "masked",
  },
  {
    title: { en: "The answer comes back complete", az: "Cavab tam qayıdır" },
    body: { en: "Argos puts the real values back for the employee.", az: "Argos real dəyərləri işçi üçün yerinə qaytarır." },
    text: {
      en: "Dear {Aysel Karimova}, thank you for your message. We will call you on {+994 50 000 11 22}.",
      az: "Hörmətli {Aysel Kərimova}, müraciətiniz üçün təşəkkür edirik. Sizə {+994 50 000 11 22} nömrəsi ilə zəng edəcəyik.",
    },
    kind: "restored",
  },
];

const VALUE_CLS = {
  real: "bg-[#1E6FF1]/12 text-ink",
  masked: `border border-dashed border-[#1E6FF1]/50 font-mono text-[0.86em] ${BLUE_TEXT}`,
  restored: "bg-[#16A36B]/15 text-ink",
};

function Message({ text, kind }: { text: string; kind: keyof typeof VALUE_CLS }) {
  const parts: ReactNode[] = text.split(/\{([^}]+)\}/).map((s, i) =>
    i % 2 ? (
      <span key={i} className={`rounded-[5px] box-decoration-clone px-1 py-0.5 ${VALUE_CLS[kind]}`}>
        {s}
      </span>
    ) : (
      s
    ),
  );
  return <p className="text-[16px] leading-[1.85] text-ink-2 [overflow-wrap:anywhere]">{parts}</p>;
}

const FINDS: Record<Lang, string[]> = {
  en: ["Full names", "Phone numbers", "E-mail addresses", "Addresses", "Dates of birth", "FIN codes", "VÖEN (tax ID)", "Bank cards, expiry date and CVV", "IBAN", "Passwords", "API keys"],
  az: ["Ad və soyad", "Telefon", "E-poçt", "Ünvan", "Doğum tarixi", "FİN", "VÖEN", "Bank kartı, bitmə tarixi və CVV", "IBAN", "Parollar", "API açarları"],
};

const NOW: { k: P; v: P }[] = [
  { k: { en: "AI", az: "AI" }, v: { en: "ChatGPT", az: "ChatGPT" } },
  { k: { en: "Computer", az: "Kompüter" }, v: { en: "Windows, Chrome browser", az: "Windows, Chrome brauzeri" } },
  { k: { en: "Files", az: "Fayllar" }, v: { en: "Word (docx), Excel (xlsx), CSV, TXT", az: "Word (docx), Excel (xlsx), CSV, TXT" } },
];
const PLANNED: { k: P; v: P }[] = [
  { k: { en: "AI", az: "AI" }, v: { en: "Claude or Gemini next", az: "Növbəti: Claude və ya Gemini" } },
  { k: { en: "Files", az: "Fayllar" }, v: { en: "PDF", az: "PDF" } },
  { k: { en: "Shadow AI", az: "Shadow AI" }, v: { en: "Detecting AI tools used without approval", az: "İcazəsiz istifadə olunan AI alətlərinin aşkarlanması" } },
];

const SETUP: { title: P; body: P }[] = [
  {
    title: { en: "On your own server", az: "Öz serverinizdə" },
    body: {
      en: "Argos is installed on-premise. The real values are kept on your company's server.",
      az: "Argos on-premise qurulur. Real dəyərlər şirkətinizin öz serverində saxlanılır.",
    },
  },
  {
    title: { en: "An agent on each computer", az: "Hər kompüterdə agent" },
    body: {
      en: "A small program is installed on the employee's Windows computer. People keep working in ChatGPT the way they do now.",
      az: "İşçinin Windows kompüterinə proqram qurulur. İşçilər ChatGPT-də indiki kimi işləməyə davam edir.",
    },
  },
  {
    title: { en: "Your own dictionary", az: "Öz lüğətiniz" },
    body: {
      en: "Add the words your company keeps confidential, and Argos masks them too.",
      az: "Şirkətinizin məxfi sözlərini əlavə edin, Argos onları da maskalasın.",
    },
  },
];

function Support({ title, items, planned }: { title: string; items: { k: P; v: P }[]; planned?: boolean }) {
  const lang = useLang();
  return (
    <div className={`h-full rounded-[var(--r-xl)] border p-6 md:p-8 ${planned ? "border-dashed border-line-strong" : "border-line bg-surface"}`}>
      <h3 className="t-h3 flex items-center gap-3 text-ink">
        <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${planned ? "border border-ink-3" : ""}`} style={planned ? undefined : { background: BLUE }} />
        {title}
      </h3>
      <dl className="mt-6">
        {items.map((x) => (
          <div key={x.k.en} className="grid gap-x-4 gap-y-1 border-t border-line py-4 sm:grid-cols-[110px_1fr]">
            <dt className="text-[14px] leading-[1.7] text-ink-3">{x.k[lang]}</dt>
            <dd className="text-[16px] leading-[1.5] text-ink">{x.v[lang]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Argos() {
  const lang = useLang();
  const az = lang === "az";
  const demo = (
    <Btn to={DEMO} size="lg" arrow>
      {az ? "Demo istə" : "Request a demo"}
    </Btn>
  );
  return (
    <>
      <PageHeader
        top={<ProductBar name="Argos" mark="/projects/argos/mark-80.webp" home="/products/argos" />}
        eyebrow={az ? "Sınaq mərhələsində" : "In testing"}
        title={
          <>
            {az ? (
              <>
                İşdə <span className="whitespace-nowrap">ChatGPT-dən</span> istifadə edin.
              </>
            ) : (
              "Use ChatGPT at work."
            )}{" "}
            <span className={BLUE_TEXT}>{az ? "Şəxsi məlumat sizdə qalsın." : "Keep personal data with you."}</span>
          </>
        }
        lead={
          az
            ? "İşçilər ChatGPT-dən istifadə etməyə davam edir. Argos şəxsi məlumatları göndərilməzdən əvvəl maskalayır, cavabda isə yerinə qaytarır. Real dəyərlər şirkətin öz serverində saxlanılır."
            : "Employees keep using ChatGPT. Argos masks personal data before it is sent and puts it back in the answer. The real values are kept on the company's own server."
        }
      >
        {demo}
      </PageHeader>

      {/* 1 · One message, there and back */}
      <Section className="pt-0 md:pt-0">
        <Reveal>
          <Eyebrow>{az ? "Necə işləyir" : "How it works"}</Eyebrow>
          <h2 className="t-h2 max-w-[22ch] text-ink">{az ? "Bir mesajın yolu." : "The path of one message."}</h2>
        </Reveal>
        <ol className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-5">
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.kind} delay={i * 0.08} className="min-w-0">
              <div className="flex h-full flex-col rounded-[var(--r-xl)] border border-line bg-surface p-6 md:p-8">
                <h3 className="t-h3 text-ink">
                  <span className={`mr-2.5 ${BLUE_TEXT}`}>{i + 1}</span>
                  {s.title[lang]}
                </h3>
                <p className="mt-2 text-[15px] leading-[1.6] text-ink-3">{s.body[lang]}</p>
                <div className="mt-6 flex-1 rounded-[var(--r-lg)] bg-surface-2 p-5">
                  <Message text={s.text[lang]} kind={s.kind} />
                </div>
              </div>
            </Reveal>
          ))}
        </ol>
        <p className="mt-5 text-[13.5px] text-ink-3">{az ? "Nümunə. Ad və nömrələr uydurmadır." : "An example. The names and numbers are made up."}</p>
      </Section>

      {/* 2 · What it finds */}
      <Section className="pt-0 md:pt-0">
        <Duo
          head={
            <Reveal>
              <Eyebrow>{az ? "Nəyi tapır" : "What it finds"}</Eyebrow>
              <h2 className="t-h2 max-w-[16ch] text-ink">{az ? "Müştəri və işçi məlumatları." : "Customer and employee data."}</h2>
            </Reveal>
          }
        >
          <Reveal>
            <ul className="flex flex-wrap gap-2.5">
              {FINDS[lang].map((f) => (
                <li key={f} className="rounded-full border border-line bg-surface px-4 py-2 text-[15.5px] text-ink">
                  {f}
                </li>
              ))}
            </ul>
            <p className="mt-7 max-w-[56ch] text-[16px] leading-[1.65] text-ink-2">
              {az
                ? "Bunlara şirkətin öz məxfi sözlərini də əlavə etmək olur. FİN mətndə FİN kimi qeyd olunanda tanınır."
                : "You can add your company's own confidential words to these. A FIN code, the Azerbaijani personal ID code, is recognised when the text says it is one."}
            </p>
          </Reveal>
        </Duo>
      </Section>

      {/* 3 · Real screens */}
      <div className="pb-24 md:pb-36">
        <Container>
          <Reveal>
            <figure>
              <img
                src="/projects/argos/set-1600.webp"
                srcSet="/projects/argos/set-1000.webp 1000w, /projects/argos/set-1600.webp 1600w"
                sizes="(min-width: 1200px) 1134px, calc(100vw - 41px)"
                width={1600}
                height={1000}
                loading="lazy"
                decoding="async"
                alt={
                  az
                    ? "Argos ekranları: həssas dəyərləri seçilmiş sənəd, AI-ın gördüyü maskalanmış variant və dəyərləri bərpa olunmuş cavab."
                    : "Argos screens: a document with sensitive values highlighted, the masked version the AI sees, and an answer with the values restored."
                }
                className="block h-auto w-full rounded-[var(--r-xl)] shadow-[var(--e3)]"
              />
              <figcaption className="mt-4 text-[13.5px] text-ink-3">
                {az ? "Argos-da sənəd yoxlaması, nümunə məlumatla." : "Checking a document in Argos, with sample data."}
              </figcaption>
            </figure>
          </Reveal>
        </Container>
      </div>

      {/* 4 · What works now, what is planned */}
      <Section className="pt-0 md:pt-0">
        <Reveal>
          <Eyebrow>{az ? "Nə ilə işləyir" : "What it works with"}</Eyebrow>
          <h2 className="t-h2 max-w-[22ch] text-ink">{az ? "İndi var, sonra gələcək." : "Here now, and coming later."}</h2>
        </Reveal>
        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
          <Reveal className="min-w-0">
            <Support title={az ? "İndi" : "Now"} items={NOW} />
          </Reveal>
          <Reveal delay={0.06} className="min-w-0">
            <Support title={az ? "Planda" : "Planned"} items={PLANNED} planned />
          </Reveal>
        </div>
      </Section>

      {/* 5 · Installation */}
      <Section className="pt-0 md:pt-0">
        <Duo
          head={
            <Reveal>
              <Eyebrow>{az ? "Quraşdırma" : "Installation"}</Eyebrow>
              <h2 className="t-h2 max-w-[16ch] text-ink">{az ? "Şirkətinizin içində işləyir." : "It runs inside your company."}</h2>
              <p className="mt-5 max-w-[40ch] text-[16px] leading-[1.65] text-ink-2">
                {az
                  ? "Şəxsi məlumatlarla işləyən, müştəri və işçi məlumatını qorumaq istəyən şirkətlər üçün."
                  : "For companies that work with personal data and want to protect their customers' and employees' information."}
              </p>
            </Reveal>
          }
        >
          <Rows headingLevel={3} items={SETUP.map((s) => ({ title: s.title[lang], body: s.body[lang] }))} />
        </Duo>
      </Section>

      {/* 6 · Closing */}
      <ProductClosing
        title={az ? "Argos-u işdə görün." : "See Argos at work."}
        body={
          az
            ? "Argos sınaq mərhələsindədir: maskalama və bərpa ChatGPT-də işləyir, indi stabilliyi üzərində çalışırıq. Demo istəyin, sizinlə əlaqə saxlayaq."
            : "Argos is in testing: masking and restoring work in ChatGPT, and we are now making it more stable. Request a demo and we will get in touch."
        }
      >
        {demo}
      </ProductClosing>
    </>
  );
}
