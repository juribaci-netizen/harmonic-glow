// EPČ improvements (Marek approved "build it all", 26 Dec 2026).
// Pure helpers only: nothing here writes to the database or sends
// anything. UI layers decide what to show; Marek confirms every change.
import { isIp, isService, timeMinutes, type Entry, type Ensemble } from './epc/model'
import { isTourService, plannedHours } from './work-plan'

export type ActivityLike = {
  id?: number
  date: string
  type: string
  startTime: string | null
  endTime: string | null
  title: string
  conductor?: string | null
  venue?: string | null
  program?: string | null
  notes?: string | null
}

/* ---------- 1. Pre-submit traffic light ---------- */

export type CheckItem = { level: 'ok' | 'warn' | 'error'; label: string; detail?: string }

type ReportLike = {
  fullName: string
  ensemble: Ensemble | null
  signatureData: string | null
  entries: Entry[]
  weeklyTotals?: { weekStart: string; totalHours: number }[]
}

/**
 * Traffic-light checklist before sending. Errors mirror the existing
 * blocking validation; warnings never block (Marek's rule: a week under
 * 40 h sends as-is, no hourly flags at submission).
 */
export function submissionChecklist(report: ReportLike): CheckItem[] {
  const items: CheckItem[] = []
  items.push(report.fullName?.trim()
    ? { level: 'ok', label: 'Meno a priezvisko' }
    : { level: 'error', label: 'Chýba meno a priezvisko' })
  items.push(['orchester', 'zbor', 'sko'].includes(report.ensemble ?? '')
    ? { level: 'ok', label: 'Súbor zakrúžkovaný' }
    : { level: 'error', label: 'Zakrúžkuj súbor: orchester, zbor alebo SKO' })
  items.push(report.signatureData
    ? { level: 'ok', label: 'Podpis' }
    : { level: 'error', label: 'Chýba podpis' })

  const undecided = report.entries.filter(e => e.status === 'unconfirmed' && isService(e))
  items.push(undecided.length
    ? { level: 'warn', label: `Nevybrané Hrám/Nehrám: ${undecided.length}`, detail: 'V pláne práce vyber účasť, inak sa služby do výkazu nezapočítajú.' }
    : { level: 'ok', label: 'Hrám/Nehrám vybrané' })

  const active = report.entries.filter(e => !['removed', 'suggested', 'unconfirmed'].includes(e.status) && (isIp(e) || isService(e)))
  const seen = new Set<string>()
  let duplicate = false
  for (const e of active) {
    const key = `${e.date}|${e.startTime ?? ''}|${e.type}`
    if (e.startTime && seen.has(key)) duplicate = true
    seen.add(key)
  }
  items.push(duplicate
    ? { level: 'warn', label: 'Možná duplicita záznamu', detail: 'Dva záznamy v rovnaký deň a čas — skontroluj.' }
    : { level: 'ok', label: 'Bez duplicít' })

  const tours = active.filter(e => isTourService(e))
  items.push({ level: 'ok', label: tours.length ? `Zájazdy len ako „Zájazd“: ${tours.length}` : 'Bez zájazdov' })

  const under = (report.weeklyTotals ?? []).filter(w => Number.isFinite(w.totalHours) && w.totalHours < 40)
  items.push(under.length
    ? { level: 'warn', label: `Týždeň pod 40 h: ${under.length}`, detail: 'Len informácia — výkaz sa odošle tak, ako je.' }
    : { level: 'ok', label: 'Týždne na 40 h' })
  return items
}

export const checklistReady = (items: CheckItem[]) => !items.some(i => i.level === 'error')

/* ---------- 3. Monthly close ---------- */

/** True in the last 3 days of the month or once the month has ended. */
export function closeReminderDue(year: number, month: number, todayIso: string): boolean {
  const end = new Date(Date.UTC(year, month + 1, 0)).toISOString().slice(0, 10)
  const startWindow = new Date(Date.UTC(year, month + 1, -2)).toISOString().slice(0, 10)
  return todayIso >= startWindow && todayIso <= end || todayIso > end && todayIso.slice(0, 7) === new Date(Date.UTC(year, month + 1, 1)).toISOString().slice(0, 7)
}

/* ---------- 2. Plan import from an SF e-mail (paste, preview only) ---------- */

export type ParsedPlanLine = {
  date: string
  startTime: string | null
  endTime: string | null
  kind: 'rehearsal' | 'concert' | 'recording' | 'cancelled' | 'other'
  text: string
}

const pad = (n: number) => String(n).padStart(2, '0')
const normTime = (h: string, m?: string) => {
  const hour = Number(h), minute = m ? Number(m) : 0
  return hour >= 0 && hour <= 23 && minute >= 0 && minute < 60 ? `${pad(hour)}:${pad(minute)}` : null
}

/**
 * Parses free Slovak plan text ("Pondelok 7. 12.: 9-13 Bonis",
 * "15.12. 9.00-13.00 Gemrot", "31.12. 15:15 na pódiu") into proposed
 * lines. Ambiguous lines without a date are skipped, never guessed.
 * Nothing is written anywhere — the UI shows a diff for Marek to judge.
 */
export function parsePlanEmail(text: string, fallbackYear: number): ParsedPlanLine[] {
  const out: ParsedPlanLine[] = []
  let currentDate: string | null = null
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const dateMatch = line.match(/(\d{1,2})\.\s*(\d{1,2})\.(?:\s*(\d{4}))?/)
    if (dateMatch) {
      const day = Number(dateMatch[1]), month = Number(dateMatch[2])
      const year = dateMatch[3] ? Number(dateMatch[3]) : fallbackYear
      const iso = `${year}-${pad(month)}-${pad(day)}`
      if (day >= 1 && day <= 31 && month >= 1 && month <= 12 && new Date(iso + 'T12:00:00Z').toISOString().slice(0, 10) === iso) currentDate = iso
    }
    if (!currentDate) continue
    // Remove the date itself so "31.12." is never read as a time.
    const rest = dateMatch ? line.replace(dateMatch[0], ' ') : line
    const range = rest.match(/(\d{1,2})(?:[:.](\d{2}))?\s*[-–—]\s*(\d{1,2})(?:[:.](\d{2}))?\b/)
    const single = range ? null : rest.match(/\b(\d{1,2})[:.](\d{2})\b/)
    const startTime = range ? normTime(range[1], range[2]) : single ? normTime(single[1], single[2]) : null
    const endTime = range ? normTime(range[3], range[4]) : null
    if (!startTime && !dateMatch) continue
    const lower = line.toLocaleLowerCase('sk')
    const kind: ParsedPlanLine['kind'] = /zruš/.test(lower) ? 'cancelled'
      : /koncert/.test(lower) ? 'concert'
      : /nahráv|nahrávanie|hymn/.test(lower) ? 'recording'
      : /skúšk|generálk/.test(lower) ? 'rehearsal'
      : 'other'
    out.push({ date: currentDate, startTime, endTime, kind, text: line.slice(0, 160) })
  }
  return out
}

export type PlanDiff = { line: ParsedPlanLine; status: 'new' | 'changed' | 'same'; existing?: ActivityLike }

export function diffPlanLines(lines: ParsedPlanLine[], activities: ActivityLike[]): PlanDiff[] {
  return lines.map(line => {
    const sameDay = activities.filter(a => a.date === line.date && a.type !== 'off')
    const exact = sameDay.find(a => (a.startTime ?? null) === line.startTime && (line.endTime === null || (a.endTime ?? null) === line.endTime))
    if (exact) return { line, status: 'same', existing: exact }
    const near = sameDay[0]
    return near ? { line, status: 'changed', existing: near } : { line, status: 'new' }
  })
}

/* ---------- 4. What changed since last visit ---------- */

export type ActivitySnapshot = Record<string, string>

export function snapshotActivities(activities: ActivityLike[]): ActivitySnapshot {
  const snap: ActivitySnapshot = {}
  for (const a of activities) {
    const key = a.id != null ? String(a.id) : `${a.date}|${a.title}`
    snap[key] = [a.date, a.startTime ?? '', a.endTime ?? '', a.title, a.venue ?? ''].join('|')
  }
  return snap
}

export function changedSince(before: ActivitySnapshot, activities: ActivityLike[]): { added: ActivityLike[]; changed: ActivityLike[] } {
  const now = snapshotActivities(activities)
  const added: ActivityLike[] = [], changed: ActivityLike[] = []
  for (const a of activities) {
    const key = a.id != null ? String(a.id) : `${a.date}|${a.title}`
    if (!(key in before)) added.push(a)
    else if (before[key] !== now[key]) changed.push(a)
  }
  return { added, changed }
}

/* ---------- 5. Today / next service ---------- */

export function nextService(activities: ActivityLike[], todayIso: string, nowMinutes: number): ActivityLike | null {
  const upcoming = activities
    .filter(a => a.type !== 'off' && a.type !== 'ip' && !/zruš/i.test(a.title))
    .filter(a => a.date > todayIso || (a.date === todayIso && ((timeMinutes(a.endTime) ?? ((timeMinutes(a.startTime) ?? 0) + 180)) > nowMinutes)))
    .sort((x, y) => x.date.localeCompare(y.date) || (x.startTime ?? '99:99').localeCompare(y.startTime ?? '99:99'))
  return upcoming[0] ?? null
}

/* ---------- 8. Statistics ---------- */

export type MonthStats = { month: string; hours: number; services: number; tours: number; daysOff: number }

export function statsByMonth(activities: ActivityLike[]): MonthStats[] {
  const map = new Map<string, MonthStats>()
  for (const a of activities) {
    const month = a.date.slice(0, 7)
    const row = map.get(month) ?? { month, hours: 0, services: 0, tours: 0, daysOff: 0 }
    if (a.type === 'off') row.daysOff += 1
    else if (a.type !== 'ip') {
      row.services += 1
      row.hours += plannedHours(a.startTime, a.endTime)
      if (isTourService(a)) row.tours += 1
    }
    map.set(month, row)
  }
  return [...map.values()].sort((x, y) => x.month.localeCompare(y.month))
}
