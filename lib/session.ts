import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { user } from "@/lib/db/schema"
import { headers } from "next/headers"

const DEMO_USER = {
  id: "worktime-demo-user",
  name: "Marek Juráň",
  email: "marek@worktime.app",
  emailVerified: true,
  image: null,
} as const

/**
 * The shared demo account is only used when WORKTIME_DEMO_MODE=1 is set
 * explicitly (local development / demos). Without it, every visitor must
 * sign in: previously any unauthenticated visitor silently became the
 * demo user and could read and edit that account's EPČ data, signature
 * included, on the public deployment.
 */
const demoMode = () => process.env.WORKTIME_DEMO_MODE === "1"

export async function getSessionUser() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user) return session.user
  if (!demoMode()) return null

  await db.insert(user).values(DEMO_USER).onConflictDoNothing({ target: user.id })
  return DEMO_USER
}

export async function getUserId() {
  const current = await getSessionUser()
  if (!current) throw new Error("Unauthorized")
  return current.id
}
