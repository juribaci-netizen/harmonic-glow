import { AppShell } from "@/components/app-shell"
import { DashboardView } from "@/components/dashboard-view"
import { seasonData } from "@/lib/season-data-2026-27"
import { displayActivity } from "@/lib/work-plan"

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

export default function DashboardPage() {
  return (
    <AppShell user={{ name: "", email: "" }}>
      <DashboardView activities={activities} />
    </AppShell>
  )
}
