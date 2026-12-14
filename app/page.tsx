import { AppShell } from "@/components/app-shell"
import { DashboardView } from "@/components/dashboard-view"
import { seasonData } from "@/lib/season-data-2026-27"
import { bratislavaNow } from "@/lib/epc/model"
import { displayActivity } from "@/lib/work-plan"

// "Today" must follow Bratislava time and the current day, not the
// build date or the server timezone (UTC on Vercel).
export const dynamic = "force-dynamic"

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

export default async function DashboardPage() {
  const todayStr = bratislavaNow().date
  const end = new Date(todayStr + "T12:00:00Z")
  end.setUTCDate(end.getUTCDate() + 6)
  const endStr = end.toISOString().slice(0, 10)

  const weekActivities = activities.filter(a => a.date >= todayStr && a.date <= endStr)
  const upcoming = activities.filter(a => a.date >= todayStr && a.type !== "off").slice(0, 8)
  const today = activities.filter(a => a.date === todayStr)

  return (
    <AppShell user={{ name: "", email: "" }}>
      <DashboardView
        name=""
        activities={activities}
        today={today}
        upcoming={upcoming}
        weekActivities={weekActivities}
        recentEntries={[]}
        monthHours={0}
        monthActivityCount={0}
        monthConcertCount={0}
        todayHours={0}
      />
    </AppShell>
  )
}
