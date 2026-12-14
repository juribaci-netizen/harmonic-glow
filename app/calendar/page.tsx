import { AppShell } from "@/components/app-shell"
import { CalendarView } from "@/components/calendar-view"
import { seasonData } from "@/lib/season-data-2026-27"
import { displayActivity } from "@/lib/work-plan"

// Server component: the season dataset stays out of the client JS
// bundle, and tour services reach the browser only as "Zájazd"
// (no route, times, venue or notes in the payload).
const activities = seasonData.map((activity, index) => {
  const a = displayActivity(activity)
  return {
    id: index + 1,
    date: a.date,
    type: a.type,
    startTime: a.startTime,
    endTime: a.endTime,
    title: a.title,
    conductor: a.conductor,
    venue: a.venue,
    program: a.program,
    notes: a.notes ?? null,
  }
})

export default function CalendarPage() {
  return (
    <AppShell user={{ name: "", email: "" }}>
      <CalendarView activities={activities} />
    </AppShell>
  )
}
