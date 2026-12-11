import { NextResponse } from "next/server"
import { getMonthEntries } from "@/app/actions/time-entries"
import { bratislavaNow, validateMonth } from "@/lib/epc/model"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const now = bratislavaNow()
  const yearParam = searchParams.get("year")
  const monthParam = searchParams.get("month")
  const year = yearParam === null ? Number(now.date.slice(0, 4)) : Number(yearParam)
  const month = monthParam === null ? Number(now.date.slice(5, 7)) - 1 : Number(monthParam)
  try {
    validateMonth(year, month)
  } catch {
    return NextResponse.json({ error: "Neplatný mesiac." }, { status: 400 })
  }
  try {
    return NextResponse.json(await getMonthEntries(year, month), {
      headers: { "Cache-Control": "no-store" },
    })
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
}
