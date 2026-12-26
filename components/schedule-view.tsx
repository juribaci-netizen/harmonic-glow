"use client"

import { useEffect, useMemo, useState } from "react"
import { useI18n } from "@/components/language-provider"
import { Download } from "lucide-react"
import { setActivityParticipation, setBulkParticipation, setProgramParticipation } from '@/app/actions/schedule'
import { bratislavaNow,timeMinutes } from '@/lib/epc/model'
import { canChooseParticipation, isTourService, TOUR_SERVICE_LABEL, workProgramDisplayTitle } from '@/lib/work-plan'
import { piecesLine } from '@/lib/pieces'
import { PlanImportCard } from '@/components/improvements'
import type { SeasonActivity } from '@/lib/season-data-2026-27'

type Activity = {
  id: number
  date: string
  type: SeasonActivity['type']
  playing: boolean|null
  participationOverride:boolean
  workProgram: {id:string;title:string;start:string;end:string;activityIds:number[];playing:boolean|null}|null
  startTime: string | null
  endTime: string | null
  title: string
  conductor: string | null
  venue: string | null
  program: string | null
  notes: string | null
}

/** One-tap Hrám / Nehrám segmented control with large tap targets. */
function ParticipationButtons({value,pending,label,onChange}:{value:boolean|null;pending:boolean;label:string;onChange:(value:boolean)=>void}) {
  const option=(optionValue:boolean,text:string,selectedClass:string)=>
    <button type="button" aria-pressed={value===optionValue} disabled={pending}
      onClick={()=>{if(value!==optionValue)onChange(optionValue)}}
      className={`min-h-12 flex-1 rounded-[12px] text-[16px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8b6f4b] disabled:opacity-60 ${value===optionValue?selectedClass:'bg-black/[.04] text-black/70 active:bg-black/[.08]'}`}>
      {text}
    </button>
  return <div role="group" aria-label={label} className="flex gap-1.5">
    {option(true,'Hrám','bg-[#1e7d32] text-white')}
    {option(false,'Nehrám','bg-[#16233a] text-white')}
  </div>
}

export function ScheduleView({ activities,initialNow }: { activities: Activity[];initialNow:string }) {
  const { t, lang } = useI18n()
  const locale = lang === "sk" ? "sk-SK" : lang === "de" ? "de-DE" : "en-GB"
  const [now, setNow] = useState(() => new Date(initialNow))
  const [showPast, setShowPast] = useState(false)

  useEffect(() => {
    setNow(new Date())
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const civilNow=bratislavaNow(now),todayIso=civilNow.date

  const visible = useMemo(
    () => [...activities]
      .sort((a,b) => a.date.localeCompare(b.date) || (a.startTime ?? "99:99").localeCompare(b.startTime ?? "99:99"))
      .filter(a => {
        if (showPast) return true
        // Past services of the current month stay visible from the
        // 1st; only earlier months hide behind the toggle.
        if (a.date >= todayIso.slice(0,7)+'-01' && a.date < todayIso) return true
        if (a.date > todayIso) return true
        if (a.date < todayIso) return false
        if (!a.startTime) return true

        const end=timeMinutes(a.endTime)??(timeMinutes(a.startTime)!+180)
        return end>civilNow.minutes
      }),
    [activities, civilNow.minutes, todayIso, showPast]
  )

  const firstInProgram=useMemo(()=>{const first=new Map<string,number>();for(const activity of visible)if(activity.workProgram&&!first.has(activity.workProgram.id))first.set(activity.workProgram.id,activity.id);return first},[visible])

  // Optimistic choices, keyed "p:<programId>" / "a:<activityId>", so a tap
  // highlights instantly while only that row shows as saving.
  const [optimistic,setOptimistic]=useState<Record<string,boolean|null>>({})
  const [pendingKeys,setPendingKeys]=useState<ReadonlySet<string>>(new Set())
  const [errors,setErrors]=useState<Record<string,string>>({})
  const programValue=(a:Activity)=>a.workProgram?('p:'+a.workProgram.id in optimistic?optimistic['p:'+a.workProgram.id]:a.workProgram.playing):null
  const activityValue=(a:Activity)=>{
    if('a:'+a.id in optimistic)return optimistic['a:'+a.id]
    // A program choice made in this session resets service exceptions.
    if(a.workProgram&&'p:'+a.workProgram.id in optimistic)return optimistic['p:'+a.workProgram.id]
    return a.playing
  }
  const isOverride=(a:Activity)=>'a:'+a.id in optimistic?optimistic['a:'+a.id]!==null&&optimistic['a:'+a.id]!==programValue(a):a.participationOverride&&!(a.workProgram&&'p:'+a.workProgram.id in optimistic)
  const runChoice=async(key:string,value:boolean|null,save:()=>Promise<{error?:string}>)=>{
    const previous=optimistic[key],had=key in optimistic
    setOptimistic(current=>({...current,[key]:value}))
    setPendingKeys(current=>new Set(current).add(key))
    setErrors(current=>({...current,[key]:''}))
    try{
      const result=await save()
      if(result.error)throw new Error(result.error)
    }catch(error){
      setOptimistic(current=>{const next={...current};if(had)next[key]=previous;else delete next[key];return next})
      setErrors(current=>({...current,[key]:error instanceof Error&&error.message?error.message:'Výber sa nepodarilo uložiť. Skúste to znova.'}))
    }finally{
      setPendingKeys(current=>{const next=new Set(current);next.delete(key);return next})
    }
  }
  const chooseProgram=(a:Activity,value:boolean)=>{if(a.workProgram)void runChoice('p:'+a.workProgram.id,value,()=>setProgramParticipation(a.workProgram!.id,value))}
  const chooseActivity=(a:Activity,value:boolean|null)=>void runChoice('a:'+a.id,value,()=>setActivityParticipation(a.id,value))

  const undecided=visible.filter(a=>canChooseParticipation(a)&&activityValue(a)===null)
  const bulkPending=pendingKeys.has('bulk')
  const chooseAllUndecided=(value:boolean)=>{
    // Preserve existing service exceptions: only whole undecided programs
    // are set as programs, everything else service by service.
    const programIds=new Set<string>(),activityIds:number[]=[]
    for(const a of undecided){
      if(a.workProgram&&programValue(a)===null&&!isOverride(a))programIds.add(a.workProgram.id)
      else activityIds.push(a.id)
    }
    const keys=[...[...programIds].map(id=>'p:'+id),...activityIds.map(id=>'a:'+id)]
    const previous=keys.map(key=>[key,key in optimistic,optimistic[key]] as const)
    setOptimistic(current=>({...current,...Object.fromEntries(keys.map(key=>[key,value]))}))
    setPendingKeys(current=>new Set(current).add('bulk'))
    setErrors(current=>({...current,bulk:''}))
    void (async()=>{
      try{
        const result=await setBulkParticipation([...programIds],activityIds,value)
        if(result.error)throw new Error(result.error)
      }catch(error){
        setOptimistic(current=>{const next={...current};for(const [key,had,old] of previous){if(had)next[key]=old;else delete next[key]}return next})
        setErrors(current=>({...current,bulk:error instanceof Error&&error.message?error.message:'Výber sa nepodarilo uložiť. Skúste to znova.'}))
      }finally{
        setPendingKeys(current=>{const next=new Set(current);next.delete('bulk');return next})
      }
    })()
  }

  const grouped = useMemo(() => {
    const map = new Map<string, Activity[]>()
    for (const a of visible) {
      const list = map.get(a.date) ?? []
      list.push(a)
      map.set(a.date, list)
    }
    return Array.from(map.entries())
  }, [visible])

  const typeLabel = (type: string) => {
    const map: Record<string, string> = {
      rehearsal: t.type_rehearsal,
      concert: t.type_concert,
      recording: t.type_recording,
      dress: t.type_dress,
      off: t.type_off,
      ip: t.type_ip,
      other: t.type_other,
    }
    return map[type] ?? type
  }

  const timeLabel = (a: Activity) =>
    a.startTime ? a.startTime + (a.endTime ? " – " + a.endTime : "") : ""

  const staffingLabel = (a: Activity) => {
    const text = [a.program, a.notes].filter(Boolean).join(" ")
    return text.match(/Obsadenie(?:\s+sláčikov)?\s+[^.]+\.?/i)?.[0] ?? null
  }

  const cleanProgram = (a: Activity) =>
    a.program?.replace(/Obsadenie(?:\s+sláčikov)?\s+[^.]+\.?/i, "").replace(/\s+/g, " ").trim() || null

  const isProgramPlaceholder = (program: string) =>
    /^(Program koncertu|Pokračovanie|Dodatočne|Koncert bude|Koncert v spolupráci|Koncert v rámci|Koncert v Prahe|Koncert k Roku|Vianočné koncerty|Príprava programu|Pracovný plán)/i.test(program)

  // Resolved once per dataset instead of an O(n) scan per rendered
  // row on every minute tick / optimistic tap.
  const resolvedPrograms = useMemo(() => {
    const cleaned = activities.map(activity => ({ activity, program: cleanProgram(activity) }))
    const usable = cleaned.filter(c => c.program && !isProgramPlaceholder(c.program))
    const map = new Map<number, string | null>()
    for (const a of activities) {
      const own = cleanProgram(a)
      if (own && !isProgramPlaceholder(own)) { map.set(a.id, own); continue }
      let best: string | null = null, bestDistance = Infinity
      for (const candidate of usable) {
        if (candidate.activity.id === a.id) continue
        if (a.conductor ? candidate.activity.conductor !== a.conductor
                        : !(a.type === "recording" && candidate.activity.type === "recording")) continue
        const distance = Math.abs(new Date(candidate.activity.date).getTime() - new Date(a.date).getTime())
        if (distance <= 14 * 24 * 60 * 60 * 1000 && distance < bestDistance) {
          bestDistance = distance; best = candidate.program
        }
      }
      map.set(a.id, best)
    }
    return map
    // cleanProgram/isProgramPlaceholder are pure helpers over the row.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activities])
  const resolvedProgram = (a: Activity) => resolvedPrograms.get(a.id) ?? null

  const cleanNotes = (a: Activity) =>
    a.notes?.replace(/Obsadenie(?:\s+sláčikov)?\s+[^.]+\.?/i, "").replace(/\s+/g, " ").trim() || null

  return (
    <div className="mx-auto w-full max-w-[430px] pb-6">
      <header className="sticky top-0 z-20 -mx-5 border-b border-black/[.05] bg-[#faf7f1]/95 px-5 pb-4 pt-[calc(env(safe-area-inset-top)+12px)] backdrop-blur-2xl">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[38px] font-normal leading-none tracking-[-.05em]">Plán práce</h1>
          </div>
          <a
            href="/api/work-plan"
            target="_blank"
            rel="noreferrer"
            aria-label="Otvoriť PDF plán práce"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-black text-white transition-transform active:scale-95"
          >
            <Download className="h-[18px] w-[18px]" />
          </a>
        </div>
      </header>

      <div className="pt-4">
        <PlanImportCard activities={activities} />
        <label className="flex min-h-12 items-center gap-2.5 text-[15px] text-black/60">
          <input type="checkbox" checked={showPast} onChange={event => setShowPast(event.target.checked)} className="h-6 w-6 accent-[#9a6b2f]"/>
          Zobraziť aj služby pred začiatkom mesiaca
        </label>
        <div className="mb-4 rounded-[20px] border border-black/[.07] bg-[#f6f2ec] px-4 py-3">
          <p role="status" className="text-sm font-medium text-black/75">
            {undecided.length===0?'Všetky zobrazené služby sú vybrané ✓':`Nevybraných služieb: ${undecided.length}`}
          </p>
          {undecided.length>0&&<div className="mt-2.5 flex gap-1.5">
            <button type="button" disabled={bulkPending} onClick={()=>chooseAllUndecided(true)} className="min-h-12 flex-1 rounded-[12px] bg-[#1e7d32] text-[16px] font-semibold text-white transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8b6f4b] disabled:opacity-60">Hrám všetko</button>
            <button type="button" disabled={bulkPending} onClick={()=>chooseAllUndecided(false)} className="min-h-12 flex-1 rounded-[12px] bg-[#16233a] text-[16px] font-semibold text-white transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8b6f4b] disabled:opacity-60">Nehrám všetko</button>
          </div>}
          {bulkPending&&<p role="status" className="mt-2 text-[13px] text-black/70">Ukladám…</p>}
          {errors.bulk&&<p role="alert" className="mt-2 text-xs text-red-700">{errors.bulk}</p>}
        </div>
        {grouped.map(([date, items], index) => {
          const d = new Date(date + "T00:00:00")
          const monthChanged = index === 0 || grouped[index-1][0].slice(0,7) !== date.slice(0,7)

          return (
            <div key={date}>
              {monthChanged && (
                <div className="sticky top-[calc(env(safe-area-inset-top)+77px)] z-10 -mx-1 mb-2 mt-6 bg-[#faf7f1]/95 px-1 py-2 backdrop-blur-xl first:mt-0">
                  <p className="text-[14px] font-medium capitalize tracking-[-.02em]">
                    {d.toLocaleDateString(locale,{month:"long",year:"numeric"})}
                  </p>
                </div>
              )}

              <section className="mb-3 overflow-hidden rounded-[20px] border border-black/[.07] bg-white">
                <div className="flex">
                  <div className="flex w-[66px] shrink-0 flex-col items-center justify-start border-r border-black/[.06] bg-[#f7f7f8] py-4">
                    <span className="text-[12px] font-semibold uppercase tracking-[.05em] text-black/62">
                      {d.toLocaleDateString(locale,{weekday:"short"}).replace(".","")}
                    </span>
                    <span className="text-[34px] font-normal leading-none tracking-[-.04em]">{d.getDate()}</span>
                    <span className="mt-1 text-[12px] font-semibold uppercase tracking-[.05em] text-black/62">
                      {d.toLocaleDateString(locale,{month:"short"}).replace(".","")}
                    </span>
                    {date<todayIso&&<span className="mt-1 text-[11px] font-medium text-black/50">Uplynulá</span>}
                    {date===todayIso&&<span className="mt-1 text-[11px] font-semibold text-[#8b6f4b]">Dnes</span>}
                  </div>

                  <div className="min-w-0 flex-1 divide-y divide-black/[.05]">
                    {items.map((a,itemIndex) => {
                      const off=a.type==="off"
                      const tour=isTourService(a)
                      const audition=/konkurz/i.test(a.title)
                      const cancelled=/zruš/i.test((a.title||"")+" "+(a.notes||""))
                      const time=tour?"":timeLabel(a)
                      const staffing=tour?null:staffingLabel(a)
                      const program=tour?null:resolvedProgram(a)
                      const notes=tour?null:cleanNotes(a)
                      const pieces=!tour&&!off&&!cancelled?piecesLine(program,a.notes):null
                      const label=cancelled ? "Zrušená" : off ? "Voľno" : tour ? TOUR_SERVICE_LABEL : audition ? a.title : typeLabel(a.type)
                      const programTitle=a.workProgram?workProgramDisplayTitle(a.workProgram.title,a):null
                      const repeatedTitle=a.title.trim().toLocaleLowerCase(locale)===label.trim().toLocaleLowerCase(locale)
                      const notPlaying=activityValue(a)===false
                      const subdued=off||audition

                      return (
                        <article key={a.id} data-activity-id={a.id} data-not-playing={notPlaying?"":undefined} className={"px-4 py-3 "+(subdued||notPlaying?"bg-[#fafafa]":"bg-white")}>
                          {a.workProgram&&firstInProgram.get(a.workProgram.id)===a.id&&<div className="mb-4 rounded-xl bg-[#f6f2ec] p-3">
                            <h2 className="text-sm font-semibold leading-snug">{programTitle}</h2>
                            {canChooseParticipation(a)&&<div className="mt-2.5">
                              <p className="mb-1.5 text-[13px] font-medium text-black/70">Celý program</p>
                              <ParticipationButtons label={`Účasť na programe ${programTitle}`} value={programValue(a)} pending={pendingKeys.has('p:'+a.workProgram.id)} onChange={value=>chooseProgram(a,value)}/>
                              {pendingKeys.has('p:'+a.workProgram.id)&&<p role="status" className="mt-1.5 text-[13px] text-black/70">Ukladám…</p>}
                              {errors['p:'+a.workProgram.id]&&<p role="alert" className="mt-1.5 text-xs text-red-700">{errors['p:'+a.workProgram.id]}</p>}
                            </div>}
                          </div>}
                          <div data-activity-content className={notPlaying?"opacity-50":""}>
                          <div className="flex items-baseline justify-between gap-3">
                            <h3 className={(subdued?"text-[15px] font-medium text-black/70":"text-[19px] font-semibold text-black")+" leading-tight tracking-[-.025em]"}>{label}{a.conductor&&!tour&&!off&&!cancelled?<span className="font-normal text-black/68"> · {a.conductor}</span>:null}</h3>
                            {time&&<p className={"shrink-0 tabular-nums "+(subdued?"text-[13px] font-normal text-black/62":"text-[17px] font-semibold text-black/80")}>{time}</p>}
                          </div>
                          {pieces&&<p className="mt-1 text-[16px] font-semibold leading-snug text-[#16233a]">{pieces}</p>}
                          {!tour&&!off&&!cancelled&&(program||notes||staffing||a.venue||!repeatedTitle)&&(
                            <details className="group mt-1">
                              <summary className="flex min-h-12 items-center cursor-pointer list-none text-[14px] font-medium text-black/68 [&::-webkit-details-marker]:hidden">
                                <span className="group-open:hidden">Program a detaily ›</span>
                                <span className="hidden group-open:inline">Skryť detaily</span>
                              </summary>
                              <div className="space-y-1.5 pb-1 pt-1 text-[13px] leading-[1.55] text-black/72">
                                {!repeatedTitle&&<p className="text-black/70">{a.title}</p>}
                                {program&&<p>{program}</p>}
                                {staffing&&<p className="text-black/70">{staffing}</p>}
                                {a.venue&&<p className="text-[14px] text-black/68">{a.venue}</p>}
                                {notes&&<p className="text-[14px] text-black/68">{notes}</p>}
                              </div>
                            </details>
                          )}
                          </div>
                          {canChooseParticipation(a)&&<div className="mt-3 border-t border-black/[.06] pt-3">
                            {a.workProgram&&firstInProgram.get(a.workProgram.id)===a.id&&<p className="mb-1.5 text-[13px] font-medium text-black/70">Len táto služba</p>}
                            <ParticipationButtons label={tour?`Účasť služby ${TOUR_SERVICE_LABEL} ${a.date}`:`Účasť služby ${a.date} ${a.startTime??''}`} value={activityValue(a)} pending={pendingKeys.has('a:'+a.id)} onChange={value=>chooseActivity(a,value)}/>
                            <div className="flex items-center gap-3">
                              {isOverride(a)&&a.workProgram&&<button type="button" disabled={pendingKeys.has('a:'+a.id)} onClick={()=>chooseActivity(a,null)} className="min-h-12 text-[14px] font-medium text-black/70 underline-offset-2 hover:underline disabled:opacity-50">Výnimka · podľa programu</button>}
                              {pendingKeys.has('a:'+a.id)&&<p role="status" className="text-[13px] text-black/70">Ukladám…</p>}
                            </div>
                            {errors['a:'+a.id]&&<p role="alert" className="mt-1 text-xs text-red-700">{errors['a:'+a.id]}</p>}
                          </div>}
                        </article>
                      )
                    })}
                  </div>
                </div>
              </section>
            </div>
          )
        })}
      </div>
    </div>
  )
}
