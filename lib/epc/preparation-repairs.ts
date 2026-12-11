import { assignedSlots, isIp, timeMinutes, WEEKLY_TARGET_MINUTES, type Entry, type Slot } from './model'
import { blockedTimes, clockTime, countedHours, overlaps, IP_BLOCK_MINUTES } from './ip-planning'
import type { PreparationPreferences } from './preparation-preferences'

export type PreparationRepair={date:string;slot:Slot;startTime:string;endTime:string;hours:number;weekStart:string;missingHours:number;replacesCleared:boolean}
export function preparationRepairs(entries:Entry[],year:number,month:number,preferences:PreparationPreferences):PreparationRepair[]{
  const first=new Date(Date.UTC(year,month,1)),last=new Date(Date.UTC(year,month+1,0))
  first.setUTCDate(first.getUTCDate()-(first.getUTCDay()+6)%7)
  const suggestions:PreparationRepair[]=[]
  for(let monday=new Date(first);monday<=last;monday.setUTCDate(monday.getUTCDate()+7)){
    const dates=Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setUTCDate(d.getUTCDate()+i);return d.toISOString().slice(0,10)})
    const week=entries.filter(e=>dates.includes(e.date)),counted=Math.round(countedHours(week)*60),missing=WEEKLY_TARGET_MINUTES-counted
    // Repairs are whole 4-hour stacks too: offer one only while the week is
    // below the 40 h target and the stack does not push it above target.
    if(missing<=0||counted+IP_BLOCK_MINUTES>WEEKLY_TARGET_MINUTES)continue
    const candidates:PreparationRepair[]=[]
    for(const date of dates){
      const rows=week.filter(e=>e.date===date),ips=assignedSlots(rows,'ip')
      const slot=ips.findIndex(e=>!e||e.status==='removed')
      if(slot<0)continue
      const active=rows.filter(e=>!['removed','suggested','unconfirmed'].includes(e.status)&&isIp(e))
      if(active.some(e=>timeMinutes(e.startTime)===null||timeMinutes(e.endTime)===null))continue
      const blocked=[...blockedTimes(date,rows),...active.map(e=>[timeMinutes(e.startTime)!,timeMinutes(e.endTime)!] as [number,number])]
      const day=new Date(date+'T12:00:00Z').getUTCDay(),start=day===0||day===6?preferences.weekendStart:preferences.weekdayStart
      const lunch=Math.max(780,start+240)
      blocked.push([lunch,lunch+60])
      if(480-Math.round(countedHours(rows)*60)<IP_BLOCK_MINUTES)continue
      for(let from=Math.ceil(start/30)*30;from+IP_BLOCK_MINUTES<=preferences.preferredEnd;from+=30){
        if(overlaps(from,from+IP_BLOCK_MINUTES,blocked))continue
        candidates.push({date,slot:(slot+1) as Slot,startTime:clockTime(from),endTime:clockTime(from+IP_BLOCK_MINUTES),hours:IP_BLOCK_MINUTES/60,weekStart:dates[0],missingHours:missing/60,replacesCleared:ips[slot]?.status==='removed'})
        break
      }
    }
    // Offer one concrete block per week, then recompute after each confirmation.
    candidates.sort((a,b)=>b.hours-a.hours||countedHours(week.filter(e=>e.date===a.date))-countedHours(week.filter(e=>e.date===b.date))||a.date.localeCompare(b.date))
    if(candidates[0])suggestions.push(candidates[0])
  }
  return suggestions
}
