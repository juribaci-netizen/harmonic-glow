import type { SeasonActivity } from './season-data-2026-27'

export const isAudition = (activity: {title:string;type?:string}) => activity.type!=='individual' && activity.type!=='ip' && /konkurz/i.test(activity.title)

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
