import { db } from "@/lib/db"
import { user } from "@/lib/db/schema"

/**
 * No sign-in (Marek's explicit request, 12 Dec 2026): the app opens
 * straight in for everyone, e.g. colleagues via the QR code, and every
 * visitor uses the single shared dataset that already holds Marek's
 * production records. No other user's data is ever read.
 *
 * Risk, accepted by Marek: anyone with the link can view and edit this
 * shared EPČ dataset, signature included.
 */
const SHARED_USER = {
  id: "worktime-demo-user",
  name: "Marek Juráň",
  email: "juribaci@gmail.com",
  emailVerified: true,
  image: null,
} as const

let ensured: Promise<unknown> | null = null

export async function getSessionUser() {
  ensured ??= db
    .insert(user)
    .values(SHARED_USER)
    .onConflictDoNothing({ target: user.id })
    .catch((error) => {
      ensured = null
      throw error
    })
  await ensured
  return SHARED_USER
}

export async function getUserId() {
  return SHARED_USER.id
}
