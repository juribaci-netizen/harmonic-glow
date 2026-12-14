import type { SeasonActivity } from './season-data-2026-27'

export const isAudition = (activity: {title:string;type?:string}) => activity.type!=='individual' && activity.type!=='ip' && /konkurz/i.test(activity.title)

export const TOUR_SERVICE_LABEL = 'Zájazd'

/**
 * A tour/travel service is shown to the musician only as “Zájazd”.
 * The published title, route and times stay in the internal data for
 * participation checks and whole-hour calculations; rehearsals and
 * concerts that merely happen on tour keep their own labels/program.
 */
export function isTourService(activity: {title:string;type?:string}) {
  if (activity.type==='off' || activity.type==='ip' || activity.type==='individual') return false
  const title = activity.title.trim()
  return /^(zájazd|turné|odjazd|návrat|presun|odlet|prílet)/i.test(title)
    || /^cesta\s+(vlakom|autobusom|lietadlom|loďou|autom|do|na|z)\b/i.test(title)
    || /^cesta\b.*(?:→|–|-)/i.test(title)
    || /^(vlak|autobus|let)\b/i.test(title)
}

export function serviceDisplayTitle(activity: {title:string;type?:string}) {
  return isTourService(activity) ? TOUR_SERVICE_LABEL : activity.title
}

export function displayActivity<T extends {
  title:string
  type?:string
  conductor?:string|null
  venue?:string|null
  program?:string|null
  notes?:string|null
}>(activity:T):T {
  return isTourService(activity)
    ? {...activity,title:TOUR_SERVICE_LABEL,conductor:null,venue:null,program:null,notes:null}
    : activity
}

export function workProgramDisplayTitle(title: string, activity: {title:string;type?:string}) {
  return isTourService(activity)
    && (title===activity.title || /zájazd|turné|praha|prahe|viedeň|vienna/i.test(title))
    ? TOUR_SERVICE_LABEL
    : title
}

export function canChooseParticipation(activity: Pick<SeasonActivity, 'type' | 'startTime' | 'title' | 'notes'>) {
  return !isAudition(activity) && activity.type !== 'off' && activity.type !== 'ip' && !/zruš/i.test(`${activity.title} ${activity.notes ?? ''}`)
}

export function plannedHours(startTime: string | null, endTime: string | null) {
  if (!startTime) return 0
  if (!endTime) return 3
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
  // Whole hours only (07:40–12:23 train counts 5 h, 30 min counts 1 h),
  // so totals stay clean and preparation stays in 4-hour blocks.
  const hours=(minutes(endTime) - minutes(startTime)) / 60
  return hours<=0?0:Math.max(1,Math.round(hours))
}
