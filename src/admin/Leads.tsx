import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Download, Mail, Trash2 } from "lucide-react";
import { get, post, type Lead, type LeadStatus } from "./api";
import { Button, Choice, Failed, Loading, Panel, errorText, num, timeText, useLoad } from "./ui";

const STATUS: Record<LeadStatus, string> = { new: "Yeni", replied: "Cavab verilib", closed: "Bağlanıb" };
const FIELD: Record<string, string> = { company: "Şirkət", role: "Vəzifə", frameworks: "Çərçivələr", message: "Mesaj" };
const TOPIC: Record<string, string> = {
  "Product inquiry": "Məhsul sorğusu",
  "Argos demo": "Argos demosu",
  Partnership: "Tərəfdaşlıq",
  Investment: "İnvestisiya",
  Other: "Digər",
  Demo: "GRC360 demo",
  "Early access": "GRC360 erkən giriş",
};
export const topicText = (t?: string) => (t ? (TOPIC[t] ?? t) : "Mövzusuz");
const topic = (l: Lead) => topicText(l.fields.topic);

function saveCsv(leads: Lead[]) {
  // A cell starting with = + - @ would run as a formula in Excel, so it gets an apostrophe.
  const cell = (v = "") => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const rows = [
    ["Tarix", "Vəziyyət", "Mövzu", "Ad", "E-poçt", "Şirkət", "Vəzifə", "Çərçivələr", "Mesaj"],
    ...leads.map((l) => [timeText(l.at), STATUS[l.status], topic(l), l.fields.name, l.fields.email, l.fields.company, l.fields.role, l.fields.frameworks, l.fields.message]),
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  a.download = "strativu-muracietler.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function Row({ lead, onChange, onDelete }: { lead: Lead; onChange: (s: LeadStatus) => Promise<void>; onDelete: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const act = async (f: () => Promise<void>) => {
    setBusy(true);
    setError("");
    await f().catch((e) => setError(errorText(e)));
    setBusy(false);
  };
  return (
    <li className="border-t border-line first:border-t-0">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="grid w-full cursor-pointer grid-cols-[10px_minmax(0,1fr)_20px] items-center gap-x-4 px-5 py-4 text-left hover:bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand md:grid-cols-[10px_minmax(0,5fr)_minmax(0,4fr)_auto_20px] md:px-6"
        >
          <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${lead.status === "new" ? "bg-brand" : "border border-line-strong"}`} />
          <span className="min-w-0">
            <span className={`block truncate text-[15.5px] leading-[1.5] text-ink ${lead.status === "new" ? "font-semibold" : "font-medium"}`}>{lead.fields.name}</span>
            <span className="block truncate text-[14px] leading-[1.5] text-ink-3">{lead.fields.company || lead.fields.email}</span>
          </span>
          <span className="min-w-0 truncate text-[14.5px] leading-[1.5] text-ink-2 max-md:col-start-2 max-md:row-start-2 max-md:mt-1">{topic(lead)}</span>
          <span className="text-[13.5px] text-ink-3 max-md:col-start-2 max-md:row-start-3">
            {lead.status !== "new" && `${STATUS[lead.status]}, `}
            {timeText(lead.at)}
          </span>
          <ChevronDown aria-hidden className={`h-5 w-5 text-ink-3 transition-transform max-md:col-start-3 max-md:row-start-1 ${open ? "rotate-180" : ""}`} strokeWidth={1.75} />
        </button>
      </h2>
      {open && (
        <div className="px-5 pb-6 pt-1 md:pl-[50px] md:pr-6">
          <p className="text-[15px]">
            <a className="link-line text-brand-ink [overflow-wrap:anywhere]" href={`mailto:${lead.fields.email}`}>
              {lead.fields.email}
            </a>
          </p>
          <dl className="mt-3 max-w-[72ch] space-y-3">
            {Object.keys(FIELD)
              .filter((k) => lead.fields[k])
              .map((k) => (
                <div key={k}>
                  <dt className="text-[13.5px] text-ink-3">{FIELD[k]}</dt>
                  <dd className="whitespace-pre-wrap text-[15.5px] leading-[1.6] text-ink [overflow-wrap:anywhere]">{lead.fields[k]}</dd>
                </div>
              ))}
          </dl>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${encodeURIComponent(lead.fields.email)}?subject=${encodeURIComponent("Strativu")}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--r-sm)] bg-brand px-4 text-[14.5px] font-medium text-on-brand hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <Mail aria-hidden className="h-4 w-4" /> Cavab yaz
            </a>
            <Choice
              label="Vəziyyət"
              value={lead.status}
              onChange={(s) => void act(() => onChange(s))}
              options={(Object.keys(STATUS) as LeadStatus[]).map((s) => ({ value: s, label: STATUS[s] }))}
            />
            {sure ? (
              <>
                <Button kind="danger" disabled={busy} onClick={() => void act(onDelete)}>
                  Həmişəlik sil
                </Button>
                <Button disabled={busy} onClick={() => setSure(false)}>
                  Saxla
                </Button>
              </>
            ) : (
              <Button onClick={() => setSure(true)}>
                <Trash2 aria-hidden className="h-4 w-4" /> Sil
              </Button>
            )}
          </div>
          {error && (
            <p role="alert" className="mt-3 text-[14.5px] text-warn">
              {error}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

export function Leads({ onNew }: { onNew?: (n: number) => void }) {
  const { data, error, loading, again, change } = useLoad(() => get<{ total: number; leads: Lead[] }>("view=leads"), []);
  const [status, setStatus] = useState<LeadStatus | "all">("all");
  const [text, setText] = useState("");
  const leads = data?.leads ?? [];
  const list = useMemo(() => {
    const q = text.trim().toLocaleLowerCase("az");
    return leads.filter(
      (l) => (status === "all" || l.status === status) && (!q || [topic(l), ...Object.values(l.fields)].join(" ").toLocaleLowerCase("az").includes(q)),
    );
  }, [leads, status, text]);
  const fresh = data?.leads.filter((l) => l.status === "new").length;
  useEffect(() => {
    if (fresh !== undefined) onNew?.(fresh);
  }, [fresh, onNew]);
  const count = (s: LeadStatus) => leads.filter((l) => l.status === s).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-ink">Müraciətlər</h1>
        {leads.length > 0 && (
          <Button onClick={() => saveCsv(list)} disabled={!list.length}>
            <Download aria-hidden className="h-4 w-4" /> Excel üçün yüklə
          </Button>
        )}
      </div>
      {Boolean(error) && <Failed error={error} retry={again} />}
      {!data && loading && <Loading rows={2} />}
      {data && !leads.length && (
        <Panel title="Hələ müraciət yoxdur" note="Əlaqə və GRC360 formalarından gələn hər müraciət burada görünəcək. Bu gündən əvvəlkilər yalnız mailinizdədir.">
          {null}
        </Panel>
      )}
      {leads.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Choice
              label="Vəziyyətə görə"
              value={status}
              onChange={setStatus}
              options={[
                { value: "all", label: `Hamısı ${leads.length}` },
                { value: "new", label: `Yeni ${count("new")}` },
                { value: "replied", label: `Cavab verilib ${count("replied")}` },
                { value: "closed", label: `Bağlanıb ${count("closed")}` },
              ]}
            />
            <input
              type="search"
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Müraciətlərdə axtar"
              placeholder="Ad, şirkət və ya mətn"
              className="min-h-11 min-w-0 flex-1 basis-56 rounded-[var(--r-sm)] border border-field-line bg-surface px-3.5 text-[15px] text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand"
            />
          </div>
          {list.length ? (
            <ul className="overflow-hidden rounded-[var(--r-lg)] border border-line bg-surface">
              {list.map((l) => (
                <Row
                  key={l.id}
                  lead={l}
                  onChange={async (s) => {
                    await post({ action: "lead-status", id: l.id, status: s });
                    change((d) => ({ ...d, leads: d.leads.map((x) => (x.id === l.id ? { ...x, status: s } : x)) }));
                  }}
                  onDelete={async () => {
                    await post({ action: "lead-delete", id: l.id });
                    change((d) => ({ total: d.total - 1, leads: d.leads.filter((x) => x.id !== l.id) }));
                  }}
                />
              ))}
            </ul>
          ) : (
            <Panel title="Uyğun müraciət tapılmadı">
              <Button
                className="mt-4"
                onClick={() => {
                  setStatus("all");
                  setText("");
                }}
              >
                Filtri təmizlə
              </Button>
            </Panel>
          )}
          <p className="text-[14px] leading-[1.6] text-ink-3">
            {data!.total > leads.length && `Son ${num(leads.length)} müraciət göstərilir, cəmi ${num(data!.total)}. `}
            Məxfilik siyasətinə görə müraciətlər 12 aydan sonra buradan özü silinir.
          </p>
        </>
      )}
    </div>
  );
}
