"use server"

import { db } from "@/lib/db"
import { concertVideo } from "@/lib/db/schema"
import { getUserId } from "@/lib/session"
import { count, desc } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { concertVideoSeed } from "@/lib/season-data"
import { concertArchiveSeed } from "@/lib/concert-archive"

export async function getVideos() {
  await getUserId()
  return db.select().from(concertVideo).orderBy(desc(concertVideo.date))
}

export async function seedVideos() {
  await getUserId()
  const [{ value }] = await db.select({ value: count() }).from(concertVideo)
  if (value > 0) return { seeded: false }
  await db.insert(concertVideo).values(concertVideoSeed)
  revalidatePath("/videos")
  return { seeded: true }
}

export async function syncConcertArchive() {
  await getUserId()
  await db.delete(concertVideo)
  await db.insert(concertVideo).values(concertArchiveSeed)
  revalidatePath("/videos")
  return { synced: true, count: concertArchiveSeed.length }
}

export type VideoInput = {
  title: string
  date: string | null
  conductor: string | null
  venue: string | null
  description: string | null
  url: string | null
  thumbnailUrl?: string | null
}

export async function addVideo(input: VideoInput) {
  if (typeof input.title !== "string" || !input.title.trim() || input.title.length > 300) throw new Error("Neplatný názov.")
  for (const value of [input.conductor, input.venue, input.description]) {
    if (value != null && (typeof value !== "string" || value.length > 1000)) throw new Error("Neplatný údaj.")
  }
  for (const value of [input.url, input.thumbnailUrl]) {
    if (value != null && value !== "") {
      let parsed: URL
      try { parsed = new URL(value) } catch { throw new Error("Neplatná adresa.") }
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("Neplatná adresa.")
    }
  }
  await getUserId()
  await db.insert(concertVideo).values({
    title: input.title,
    date: input.date,
    conductor: input.conductor,
    venue: input.venue,
    description: input.description,
    url: input.url,
    thumbnailUrl: input.thumbnailUrl ?? null,
  })
  revalidatePath("/videos")
  return { ok: true }
}
