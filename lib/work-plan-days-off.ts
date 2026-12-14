// Explicit days off in the PDF-derived work plan (season-data-2026-27,
// type "off" with no choosable service the same day). Kept as a compact
// list so client bundles do not ship the whole season dataset just to
// grey out free days; tests/work-plan-days-off.test.ts asserts this
// list stays in sync with the season data. Missing dates are not off.
export const WORK_PLAN_DAYS_OFF: readonly string[] = [
  "2026-09-07","2026-09-12","2026-09-13","2026-09-17","2026-09-18",
  "2026-09-24","2026-09-25","2026-09-26","2026-09-27","2026-09-28",
  "2026-09-29","2026-10-05","2026-10-12","2026-10-13","2026-10-14",
  "2026-10-15","2026-10-16","2026-10-17","2026-10-18","2026-10-24",
  "2026-10-25","2026-10-30","2026-10-31","2026-11-01","2026-11-08",
  "2026-11-14","2026-11-15","2026-11-21","2026-11-22","2026-11-27",
  "2026-11-28","2026-11-29","2026-12-05","2026-12-06","2026-12-12",
  "2026-12-13","2026-12-14","2026-12-21","2026-12-22","2026-12-23",
  "2026-12-24","2026-12-25","2026-12-26","2026-12-27","2027-01-03",
]
const daysOff = new Set(WORK_PLAN_DAYS_OFF)
export function isWorkPlanDayOff(date: string) { return daysOff.has(date) }
