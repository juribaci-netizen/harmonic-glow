"use client"

import { useEffect, useMemo, useState } from "react"
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react"
import { useI18n } from "@/components/language-provider"
import { piecesLine } from "@/lib/pieces"
import { bratislavaNow } from "@/lib/epc/model"
import { isTourService, TOUR_SERVICE_LABEL } from "@/lib/work-plan"

type Activity = {
  id: number
  date: string
  type: string
  startTime: string | null
  endTime: string | null
  title: string
  conductor: string | null
  venue: string | null
  program: string | null
  notes?: string | null
}

const languageOptions = [
  { code: "sk", label: "Slovenčina" },
  { code: "en", label: "English" },
  { code: "de", label: "Deutsch" },
] as const

const serviceCode = (activity:Activity) => {
  if (activity.type === "off" || activity.type === "ip") return null
  if (/konkurz/i.test(activity.title)) return "A"
  if (isTourService(activity)) return "Z"
  if (activity.type === "concert") return "K"
  return "S"
}

export function CalendarView({ activities }: { activities: Activity[] }) {
  const { t, lang, setLang } = useI18n()
  const locale = lang === "sk" ? "sk-SK" : lang === "de" ? "de-DE" : "en-GB"
  // "Today" is Bratislava time even when the phone travels, and it
  // rolls over at midnight without a reload.
  const [todayIso, setTodayIso] = useState(() => bratislavaNow().date)
  useEffect(() => {
    const timer = window.setInterval(() => setTodayIso(bratislavaNow().date), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const today = new Date(todayIso + "T12:00:00")
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [selected, setSelected] = useState(todayIso)
  const year = cursor.getFullYear()
  const month = cursor.getMonth()

  const byDate = useMemo(() => {
    const map = new Map<string, Activity[]>()
    for (const activity of activities) {
      const list = map.get(activity.date)
      if (list) list.push(activity); else map.set(activity.date, [activity])
    }
    return map
  }, [activities])

  const cells = useMemo(() => {
    const first = new Date(year, month, 1)
    const days = new Date(year, month + 1, 0).getDate()
    const mondayFirstOffset = (first.getDay() + 6) % 7
    const cellCount = Math.ceil((mondayFirstOffset + days) / 7) * 7
    return Array.from({ length: cellCount }, (_, index) =>
      new Date(year, month, index - mondayFirstOffset + 1)
    )
  }, [year, month])

  const selectedActivities = (byDate.get(selected) ?? []).filter(activity => activity.type !== "off")
  const selectedDate = new Date(selected + "T00:00:00")
  const typeLabel = (type:string) => ({
    rehearsal:t.type_rehearsal, concert:t.type_concert, recording:t.type_recording,
    dress:t.type_dress, off:t.type_off, ip:t.type_ip, other:t.type_other,
  } as Record<string,string>)[type] ?? type

  const isProgramPlaceholder = (program:string) =>
    /^(Pokračovanie|Program koncertu|Dodatočne|Koncert bude|Koncert v spolupráci|Koncert v rámci|Príprava programu|Pracovný plán)/i.test(program.trim())

  // Only the selected day needs resolved programs; compute them
  // once per selection instead of scanning the season per row.
  const resolvedPrograms = useMemo(() => {
    const map = new Map<number, string | null>()
    for (const activity of selectedActivities) {
      const own = activity.program?.trim()
      if (own && !isProgramPlaceholder(own)) { map.set(activity.id, own); continue }
      let best: string | null = null, bestDistance = Infinity
      for (const candidate of activities) {
        if (candidate.id === activity.id) continue
        const program = candidate.program?.trim()
        if (!program || isProgramPlaceholder(program)) continue
        if (activity.conductor ? candidate.conductor !== activity.conductor
                                : candidate.type !== activity.type) continue
        const distance = Math.abs(new Date(candidate.date).getTime() - new Date(activity.date).getTime())
        if (distance <= 14*24*60*60*1000 && distance < bestDistance) {
          bestDistance = distance; best = program
        }
      }
      map.set(activity.id, best)
    }
    return map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activities, selected])
  const resolvedProgram = (activity:Activity) => resolvedPrograms.get(activity.id) ?? null

  const moveMonth = (offset:number) => {
    const next = new Date(year, month + offset, 1)
    setCursor(next)
    setSelected(localIso(next))
  }


  return <div className="pb-5 text-[#16233a]">
    <header className="mb-5 flex items-end justify-between gap-3 pt-3">
      <div>
        <p className="text-[13px] font-medium uppercase tracking-[.14em] text-[#826b50]">Slovenská filharmónia</p>
        <h1 className="mt-1 text-[36px] font-normal leading-none tracking-[-.05em]">{t.calendar}</h1>
      </div>
      <div role="group" aria-label="Language" className="flex shrink-0 items-center gap-0.5 rounded-xl border border-[#dfd2bf]/70 bg-[#fffaf2]/60 p-0.5">
        {languageOptions.map(option => (
          <button key={option.code} type="button" onClick={() => setLang(option.code)}
            aria-label={option.label} title={option.label} aria-pressed={lang === option.code}
            className={"flex h-11 w-11 items-center justify-center rounded-lg text-[13px] font-semibold tracking-[.04em] transition-colors hover:bg-[#e9ddca] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78552f] " + (lang === option.code ? "bg-[#e9ddca] text-[#634523] shadow-sm" : "text-[#81705c]")}>
            {option.code.toUpperCase()}
          </button>
        ))}
      </div>
    </header>

    <section className="overflow-hidden rounded-[24px] border border-[#ded2bf] bg-[#fffdf9] shadow-[0_12px_36px_rgba(91,65,32,.08)]">
      <div className="flex items-center justify-between border-b border-[#e3d7c5] bg-[#eee3d2] px-4 py-4">
        <button onClick={()=>moveMonth(-1)} aria-label="Predchádzajúci mesiac" className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fffaf2] text-[#76532d] hover:bg-[#e3d0b4] focus-visible:outline-2 focus-visible:outline-[#76532d]"><ChevronLeft className="h-4 w-4"/></button>
        <p className="text-[17px] font-medium capitalize">{cursor.toLocaleDateString(locale,{month:"long",year:"numeric"})}</p>
        <button onClick={()=>moveMonth(1)} aria-label="Nasledujúci mesiac" className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fffaf2] text-[#76532d] hover:bg-[#e3d0b4] focus-visible:outline-2 focus-visible:outline-[#76532d]"><ChevronRight className="h-4 w-4"/></button>
      </div>

      <div className="grid grid-cols-7 px-3.5 pb-3 pt-4">
        {t.weekdays.map(day=><span key={day} className="py-2.5 text-center text-[13px] font-medium text-[#54432c]">{day}</span>)}
        {cells.map(date => {
          const day = date.getDate()
          const outsideMonth = date.getMonth() !== month
          const iso = localIso(date)
          const items = byDate.get(iso) ?? []
          const active = iso === selected
          const isToday = iso === todayIso
          const markerItems = items.filter(item => item.type !== "off" && item.type !== "ip")
          return <button key={iso} type="button" aria-label={date.toLocaleDateString(locale,{weekday:"long",day:"numeric",month:"long",year:"numeric"})} aria-pressed={active} aria-current={isToday?"date":undefined} onClick={()=>setSelected(iso)} className="flex h-[76px] flex-col items-center justify-center rounded-[16px] transition-colors hover:bg-[#f2e8d9] focus-visible:outline-2 focus-visible:outline-[#76532d]">
            <span className={"flex h-11 w-11 items-center justify-center rounded-full text-[18px] font-medium "+(active?"bg-[#78552f] text-white shadow-sm":(outsideMonth?"text-[#7c7062] ":"")+(isToday?"ring-2 ring-[#aa8454]":""))}>{day}</span>
            <span className="mt-1 flex h-3 items-center justify-center gap-1">
              {markerItems.map((item,markerIndex)=><i key={item.id+"-"+markerIndex} className="h-2 w-2 rounded-full bg-[#9b7444]" />)}
            </span>
          </button>
        })}
      </div>
    </section>

    {selectedActivities.length > 0 && <section className="mt-4 overflow-hidden rounded-[26px] border border-[#ded2bf] bg-[#fffdf9] shadow-[0_18px_50px_rgba(91,65,32,.08)]">
      <div className="px-5 pt-4">
        <p className="text-[13px] font-medium capitalize text-[#54432c]">
          {selectedDate.toLocaleDateString(locale,{weekday:"long",day:"numeric",month:"long"})}
        </p>
      </div>

      <div className="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(.22,1,.36,1)]" style={{gridTemplateRows:selectedActivities.length?"1fr":"0fr"}}>
        <div className="overflow-hidden">
          {selectedActivities.length===0 ? (
            <div className="px-5 pb-5 pt-3 text-[14px] text-[#54432c]">Žiadne udalosti</div>
          ) : (
            <div className="divide-y divide-[#e5dacb]">
              {selectedActivities.map(activity=>{
                const code=serviceCode(activity)
                const tour=code==="Z"
                const activityType=code==="A"?"Konkurz":tour?TOUR_SERVICE_LABEL:typeLabel(activity.type)
                const program=tour?null:resolvedProgram(activity)
                const pieces=!tour&&activity.type!=="off"&&code!=="A"?piecesLine(program,activity.notes):null
                return (
                  <article key={activity.id} className="px-5 py-4">
                    <div className="flex items-baseline justify-between gap-4">
                      <p className={"text-[13px] uppercase tracking-[.09em] "+(code==="A"?"text-[#54432c]":"text-[#54432c]")}>{activityType}</p>
                      {!tour&&activity.startTime&&<p className={"text-[26px] font-normal tracking-[-.035em] "+(code==="A"?"text-[#735d44]":"text-black")}>{activity.startTime}{activity.endTime?" – "+activity.endTime:""}</p>}
                    </div>
                    {!tour&&activity.type!=="off" && (
                      <>
                        {code==="A" && <p className="mt-2 text-[14px] leading-snug text-[#735d44]">{activity.title}</p>}
                        {pieces&&<p className="mt-2 text-[17px] font-semibold leading-snug text-[#16233a]">{pieces}</p>}
                        {program ? (
                          <details className="mt-3">
                            <summary className="flex min-h-12 items-center cursor-pointer list-none text-[15px] font-semibold text-[#6d4c1e] [&::-webkit-details-marker]:hidden">Program +</summary>
                            <p className="mt-2 text-[14px] leading-[1.55] text-[#3d3428]">{program}</p>
                          </details>
                        ) : code!=="A" ? (
                          <p className="mt-2 text-[14px] leading-snug text-[#483a2b]">{activity.title}</p>
                        ) : null}
                      </>
                    )}
                    {!tour&&activity.conductor&&<p className="mt-3 text-[13px] text-[#54432c]">Dirigent · {activity.conductor}</p>}
                    {!tour&&activity.venue&&<p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-[#54432c]"><MapPin className="h-3 w-3"/>{activity.venue}</p>}
                  </article>
                )
              })}
            </div>
          )}

        </div>
      </div>
    </section>}
  </div>
}

function localIso(date:Date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`
}
