import { DEFAULT_PREPARATION_PREFERENCES,type PreparationPreferences } from './preparation-preferences'
import { seasonData } from '../season-data-2026-27'
import { WEEKLY_TARGET_MINUTES, isIp, isService, timeMinutes, type Entry } from './model'

export const IP_START = 8 * 60
export const IP_END = 22 * 60
type Interval = [number, number]
export const clockTime = (m:number) => `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`
export function blockedTimes(date:string, entries:Entry[]):Interval[] {
  const declined=new Set(entries.filter(e=>e.status==='removed').map(e=>e.activityId))
  const activities=[...seasonData.flatMap((e,i)=>e.date===date&&!declined.has(i+1)?[e]:[]),...entries.filter(e=>e.date===date&&!isIp(e)&&e.status!=='removed'&&!(e.type==='manual-service'&&e.status==='unconfirmed'))]
  return activities.flatMap(e=>{
    if(e.type==='off'||e.type==='ip'||e.type==='individual')return []
    if(/zruš/i.test(`${e.title} ${e.notes??''}`))return []
    const start=timeMinutes(e.startTime),end=timeMinutes(e.endTime)
    // An item without a known ending cannot safely be followed by automatic IP.
    return start===null ? (e.type==='off'||!e.startTime ? [[IP_START,IP_END] as Interval] : []) : [[start,end??1440] as Interval]
  })
}
export function overlaps(start:number,end:number,blocked:Interval[]) {
  return blocked.some(([a,b])=>start<b&&end>a)
}
function preferredStart(date:string,preferences:PreparationPreferences){
  const day=new Date(date+'T12:00:00').getDay()
  return day===0||day===6?preferences.weekendStart:preferences.weekdayStart
}
function freeWindows(date:string,entries:Entry[],preferences:PreparationPreferences,late=false):Interval[] {
  const start=preferredStart(date,preferences),end=late?preferences.latestEnd:preferences.preferredEnd
  // Morning sessions may run 09–13 or 10–14, followed by a lunch break.
  const lunchStart=Math.max(780,start+240),lunchEnd=lunchStart+60
  let free:Interval[]=[[start,Math.min(lunchStart,end)],[lunchEnd,end]].filter(([a,b])=>b>a) as Interval[]
  for(const [a,b] of blockedTimes(date,entries))free=free.flatMap(([s,e])=>b<=s||a>=e?[[s,e] as Interval]:[...(a>s?[[s,a] as Interval]:[]),...(b<e?[[b,e] as Interval]:[])])
  return free
}
export function countedHours(entries:Entry[]) {
  return entries.filter(e=>!['removed','suggested','unconfirmed'].includes(e.status)&&(isIp(e)||isService(e)))
    .reduce((sum,e)=>sum+(Number.isFinite(Number(e.hours))?Math.max(0,Number(e.hours)):0),0)
}
export const IP_BLOCK_MINUTES = 240
export function planWeekIp(dates:string[],entries:Entry[],preferences:PreparationPreferences=DEFAULT_PREPARATION_PREFERENCES) {
  const active=entries.filter(e=>dates.includes(e.date)&&!['removed','suggested','unconfirmed'].includes(e.status)&&(isIp(e)||isService(e))&&!(isIp(e)&&e.status==='auto'))
  // Push every week to 40 h: individual preparation is planned in
  // whole 4-hour stacks (morning column / evening column), weekends
  // included, and one final top-up block closes a remainder under
  // 4 hours so the week lands on exactly 40. Only physical
  // impossibility (no free window, manual protection) leaves a week
  // below 40, and then it simply sends as-is, without any flag.
  let remaining=Math.max(0,WEEKLY_TARGET_MINUTES-Math.round(countedHours(active)*60))
  const planned:{date:string;startTime:string;endTime:string;hours:string}[]=[]
  const addBlock=(date:string,late=false,duration=IP_BLOCK_MINUTES)=>{
    if(remaining<duration)return
    // A manual preparation entry or explicit removal protects the entire day.
    const manual=entries.filter(e=>e.date===date&&isIp(e)&&!['auto','suggested','unconfirmed'].includes(e.status))
    if(manual.some(e=>e.status==='removed'||!e.startTime||!e.endTime))return
    if(manual.length)return
    const day=active.filter(e=>e.date===date),services=day.filter(isService)
    const generated=planned.filter(e=>e.date===date)
    const existing=[...generated,...manual.map(e=>({startTime:e.startTime!,endTime:e.endTime!}))]
    if(existing.length>=2)return
    // No 8 h/day counted cap: reaching 40 h for the week wins, as long
    // as the block fits a free window without overlapping services.
    let windows=freeWindows(date,entries,preferences,late)
    for(const ip of existing){
      const start=timeMinutes(ip.startTime)!,end=timeMinutes(ip.endTime)!
      windows=windows.flatMap(([a,b])=>end<=a||start>=b?[[a,b] as Interval]:[...(start>a?[[a,start] as Interval]:[]),...(end<b?[[end,b] as Interval]:[])])
    }
    const firstStart=Math.min(...services.map(e=>timeMinutes(e.startTime)??1440))
    const hasEvening=services.some(e=>(timeMinutes(e.startTime)??0)>=1020)
    const morning=preferredStart(date,preferences)
    const afternoon=Math.max(840,morning+300)
    const preferred=services.length>=2?(hasEvening?[afternoon,morning,1020]:[1020,afternoon,morning]):services.length&&firstStart<780?[afternoon,morning,1020]:[morning,afternoon,1020]
    // Natural stacks first: 08–12 in the morning column, 14–18 in the
    // evening column (shifted by the start preference); other starts are
    // only used when a full 4 hours fits nowhere else.
    const starts=[...new Set([...preferred,...windows.map(([a])=>Math.ceil(a/30)*30),...existing.map(ip=>timeMinutes(ip.endTime)!+30)])]
    const start=starts.find(start=>{
      const window=windows.find(([a,b])=>start>=a&&start+duration<=b)
      if(!window)return false
      // Keep separately entered blocks separated by a break.
      return !existing.some(ip=>start<timeMinutes(ip.endTime)!+30&&start+duration>timeMinutes(ip.startTime)!-30)
    })
    if(start===undefined)return
    planned.push({date,startTime:clockTime(start),endTime:clockTime(start+duration),hours:String(duration/60)})
    remaining-=duration
    return true
  }
  const byDailyLoad=()=>[...dates].sort((a,b)=>{
    const load=(date:string)=>countedHours(active.filter(e=>e.date===date))+planned.filter(e=>e.date===date).reduce((sum,e)=>sum+Number(e.hours),0)
    return load(a)-load(b)||a.localeCompare(b)
  })
  // First stack on every available day, in date order, before any day
  // gets a second stack.
  for(const date of dates)addBlock(date)
  // Second stacks go to the least loaded days first.
  for(const date of byDailyLoad())addBlock(date)
  // Only if a stack fits nowhere in normal hours may it use the later
  // end preference; it is still exactly 4 hours.
  if(preferences.latestEnd>preferences.preferredEnd)
    for(const date of byDailyLoad())addBlock(date,true)
  // Final top-up: close whatever remainder is left (weekend first,
  // then least loaded days) so the week reaches exactly 40 h.
  const weekendFirst=[...dates].sort((a,b)=>{
    const wk=(d:string)=>[0,6].includes(new Date(d+'T12:00:00').getDay())?0:1
    return wk(a)-wk(b)||byDailyLoad().indexOf(a)-byDailyLoad().indexOf(b)
  })
  while(remaining>=30){
    const duration=Math.min(remaining,IP_BLOCK_MINUTES)
    let placed=weekendFirst.some(date=>addBlock(date,false,duration))
    if(!placed&&preferences.latestEnd>preferences.preferredEnd)
      placed=weekendFirst.some(date=>addBlock(date,true,duration))
    if(!placed)break
  }
  return planned.sort((a,b)=>a.date.localeCompare(b.date)||a.startTime.localeCompare(b.startTime))
}
