"use client"

// EPČ improvements UI (approved "build it all"): today card, what
// changed, statistics, e-mail plan import preview, backup/share/section
// template. Everything is local/preview only — no writes to the plan.
import { useEffect, useMemo, useState } from "react"
import {
  changedSince, diffPlanLines, nextService, parsePlanEmail,
  snapshotActivities, statsByMonth, type ActivityLike, type ActivitySnapshot,
} from "@/lib/improvements"
import { bratislavaNow } from "@/lib/epc/model"
import { isTourService, TOUR_SERVICE_LABEL } from "@/lib/work-plan"

const card = "rounded-[20px] border border-black/[.07] bg-white p-4"
const title = "text-[15px] font-semibold uppercase tracking-[.08em] text-[#54432c]"
const fmtDay = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("sk-SK", { weekday: "long", day: "numeric", month: "long" })
const label = (a: ActivityLike) => isTourService(a) ? TOUR_SERVICE_LABEL : a.title

/* 5. Today / next service, big and readable (also from the offline cache) */
export function TodayCard({ activities }: { activities: ActivityLike[] }) {
  const [now, setNow] = useState(() => bratislavaNow())
  useEffect(() => {
    const t = window.setInterval(() => setNow(bratislavaNow()), 60_000)
    return () => window.clearInterval(t)
  }, [])
  const next = nextService(activities, now.date, now.minutes)
  if (!next) return null
  const tour = isTourService(next)
  return (
    <section className={card} aria-label="Najbližšia služba">
      <p className={title}>{next.date === now.date ? "Dnes" : "Najbližšia služba"}</p>
      <p className="mt-1 text-[26px] font-semibold leading-tight tracking-[-.02em] capitalize">
        {fmtDay(next.date)}{!tour && next.startTime ? ` · ${next.startTime}` : ""}
      </p>
      <p className="mt-1 text-[17px] font-medium">{label(next)}{!tour && next.conductor ? ` · ${next.conductor}` : ""}</p>
      {!tour && next.venue && <p className="text-[15px] text-black/65">{next.venue}</p>}
      {!tour && next.program && <p className="mt-1 text-[15px] leading-snug text-black/75">{next.program}</p>}
      {next.type === "concert" && <p className="mt-2 text-[14px] font-medium text-[#6d4c1e]">Koncertné oblečenie · topánky sú vo filharmónii</p>}
    </section>
  )
}

/* 4. What changed since the last visit (local snapshot, first visit = baseline) */
export function ChangesCard({ activities }: { activities: ActivityLike[] }) {
  const [delta, setDelta] = useState<{ added: ActivityLike[]; changed: ActivityLike[] } | null>(null)
  useEffect(() => {
    try {
      const raw = localStorage.getItem("epc-plan-snapshot")
      const before = raw ? JSON.parse(raw) as ActivitySnapshot : null
      if (before) setDelta(changedSince(before, activities))
      localStorage.setItem("epc-plan-snapshot", JSON.stringify(snapshotActivities(activities)))
    } catch { /* private mode: no snapshot, no card */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (!delta || (!delta.added.length && !delta.changed.length)) return null
  const rows = [...delta.added.map(a => ({ a, tag: "Nové" })), ...delta.changed.map(a => ({ a, tag: "Zmenené" }))].slice(0, 6)
  return (
    <section className={card} aria-label="Čo sa zmenilo">
      <p className={title}>Čo sa zmenilo od minula</p>
      <ul className="mt-2 space-y-1.5">
        {rows.map(({ a, tag }, i) => (
          <li key={i} className="flex items-baseline gap-2 text-[15px]">
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[12px] font-semibold ${tag === "Nové" ? "bg-[#e3f2e1] text-[#1e7d32]" : "bg-[#fdf0d5] text-[#8a6100]"}`}>{tag}</span>
            <span className="capitalize">{fmtDay(a.date)}</span>
            <span className="font-medium">{label(a)}{!isTourService(a) && a.startTime ? ` · ${a.startTime}` : ""}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* 8. Statistics: hours, services, tours, days off per month */
export function StatsCard({ activities }: { activities: ActivityLike[] }) {
  const today = bratislavaNow().date.slice(0, 7)
  const rows = useMemo(() => statsByMonth(activities).filter(r => r.month >= today).slice(0, 6), [activities, today])
  if (!rows.length) return null
  const max = Math.max(...rows.map(r => r.hours), 1)
  const monthName = (m: string) => new Date(m + "-15T12:00:00").toLocaleDateString("sk-SK", { month: "long" })
  return (
    <section className={card} aria-label="Štatistiky">
      <p className={title}>Štatistiky</p>
      <ul className="mt-3 space-y-2.5">
        {rows.map(r => (
          <li key={r.month}>
            <div className="flex items-baseline justify-between text-[15px]">
              <span className="font-medium capitalize">{monthName(r.month)}</span>
              <span className="tabular-nums text-black/70">{r.hours} h · {r.services} služieb{r.tours ? ` · ${r.tours}× zájazd` : ""}{r.daysOff ? ` · ${r.daysOff}× voľno` : ""}</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/[.06]">
              <div className="h-full rounded-full bg-[#c8a45c]" style={{ width: `${Math.round(r.hours / max * 100)}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* 2. Import plan from an SF e-mail: paste → diff preview, never writes */
export function PlanImportCard({ activities }: { activities: ActivityLike[] }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")
  const diff = useMemo(() => text.trim()
    ? diffPlanLines(parsePlanEmail(text, Number(bratislavaNow().date.slice(0, 4))), activities)
    : [], [text, activities])
  const statusLabel = { new: ["Nové", "bg-[#e3f2e1] text-[#1e7d32]"], changed: ["Iné ako v pláne", "bg-[#fdf0d5] text-[#8a6100]"], same: ["Už v pláne", "bg-black/[.06] text-black/60"] } as const
  return (
    <section className={`${card} mb-4`} aria-label="Import plánu z e-mailu">
      <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open}
        className="flex min-h-12 w-full items-center justify-between text-left">
        <span className="text-[16px] font-semibold">Import plánu z e-mailu SF</span>
        <span aria-hidden="true" className="text-black/50">{open ? "▾" : "›"}</span>
      </button>
      {open && (
        <div>
          <p className="text-[14px] leading-snug text-black/65">Vlož text e-mailu. Appka ukáže len rozdiely — plán sa sám nikdy neprepíše.</p>
          <textarea value={text} onChange={e => setText(e.target.value)} rows={5}
            placeholder={"Pondelok 7. 12.: 9-13 Bonis, Dvořák"}
            className="mt-2 w-full rounded-xl border border-black/15 p-3 text-[15px]" />
          {text.trim() && !diff.length && <p className="mt-2 text-[14px] text-black/65">Nenašiel som dátum ani čas. Skús vložiť celý e-mail.</p>}
          <ul className="mt-2 space-y-2">
            {diff.map((d, i) => (
              <li key={i} className="rounded-xl bg-[#f6f2ec] p-3 text-[15px]">
                <span className={`mr-2 rounded-full px-2 py-0.5 text-[12px] font-semibold ${statusLabel[d.status][1]}`}>{statusLabel[d.status][0]}</span>
                <span className="capitalize">{fmtDay(d.line.date)}</span>
                {d.line.startTime && <span className="font-semibold"> · {d.line.startTime}{d.line.endTime ? `–${d.line.endTime}` : ""}</span>}
                <span className="mt-0.5 block text-[14px] text-black/65">{d.line.text}</span>
                {d.status === "changed" && d.existing && (
                  <span className="mt-0.5 block text-[14px] text-black/65">Teraz v pláne: {label(d.existing)}{d.existing.startTime ? ` · ${d.existing.startTime}${d.existing.endTime ? `–${d.existing.endTime}` : ""}` : ""}</span>
                )}
              </li>
            ))}
          </ul>
          {diff.some(d => d.status !== "same") && (
            <p className="mt-2 text-[14px] font-medium text-[#6d4c1e]">Zmeny zapíše Sofia po tvojom potvrdení — stačí jej poslať e-mail.</p>
          )}
        </div>
      )}
    </section>
  )
}

/* 6 + 7. Backup export, share with colleagues, section template */
export function BackupShareCard({ fullName, section }: { fullName: string; section: string }) {
  const [note, setNote] = useState("")
  const [template, setTemplate] = useState(section)
  useEffect(() => {
    try { setTemplate(localStorage.getItem("epc-section-template") || section) } catch { /* ignore */ }
  }, [section])

  const exportBackup = () => {
    const data: Record<string, unknown> = { exportedAt: new Date().toISOString(), fullName, sectionTemplate: template }
    try {
      for (const key of ["epc-plan-snapshot", "epc-closed-months", "epc-section-template"]) {
        const value = localStorage.getItem(key)
        if (value) data[key] = JSON.parse(value)
      }
    } catch { /* export what we have */ }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }))
    const a = document.createElement("a")
    a.href = url
    a.download = `epc-zaloha-${bratislavaNow().date}.json`
    a.click()
    URL.revokeObjectURL(url)
    setNote("Záloha stiahnutá. Podpis a výkazy zostávajú bezpečne na serveri účtu.")
  }

  const share = async () => {
    const payload = { title: "EPČ · Worktime", text: "EPČ appka Slovenskej filharmónie — plán, Hrám/Nehrám a výkaz:", url: window.location.origin }
    try {
      if (navigator.share) { await navigator.share(payload); return }
      await navigator.clipboard.writeText(payload.url)
      setNote("Odkaz skopírovaný — pošli ho kolegom, pridajú si appku na plochu.")
    } catch { /* user cancelled */ }
  }

  return (
    <section className={card} aria-label="Záloha a zdieľanie">
      <p className={title}>Záloha a kolegovia</p>
      <label className="mt-3 block text-[15px] font-medium">
        Šablóna sekcie
        <select value={template} onChange={e => {
          setTemplate(e.target.value)
          try { localStorage.setItem("epc-section-template", e.target.value) } catch { /* ignore */ }
          setNote("Šablóna uložená v tomto telefóne.")
        }} className="mt-1 min-h-12 w-full rounded-xl border border-black/15 bg-white px-3 text-[16px]">
          {["Prvé husle", "Druhé husle", "Violy", "Violončelá", "Kontrabasy", "Dychy", "Bicie", "Zbor", "SKO"].map(s => <option key={s}>{s}</option>)}
        </select>
      </label>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={exportBackup} className="min-h-12 rounded-xl border border-black/15 px-3 text-[15px] font-semibold">Stiahnuť zálohu</button>
        <button type="button" onClick={() => void share()} className="min-h-12 rounded-xl bg-black px-3 text-[15px] font-semibold text-white">Zdieľať kolegom</button>
      </div>
      <p className="mt-2 text-[14px] leading-snug text-black/65">
        Záloha je poistka navyše — výkazy a podpis žijú na serveri tvojho účtu. Hromadné Hrám/Nehrám je v pláne práce hore.
      </p>
      {note && <p role="status" className="mt-2 text-[14px] font-medium text-[#1e7d32]">{note}</p>}
    </section>
  )
}
