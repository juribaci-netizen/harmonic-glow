import { AppShell } from '@/components/app-shell'
import { ScheduleView } from '@/components/schedule-view'
import { getActivities } from '@/app/actions/schedule'
import { getSessionUser } from '@/lib/session'
import { redirect } from 'next/navigation'

// Always read the shared dataset fresh; never prerender at build time.
export const dynamic = "force-dynamic"

export default async function SchedulePage() {
  const user = await getSessionUser()
  if (!user) redirect('/sign-in')
  const activities = await getActivities()
  return <AppShell user={{ name: user.name, email: user.email }}><ScheduleView activities={activities} initialNow={new Date().toISOString()} /></AppShell>
}
