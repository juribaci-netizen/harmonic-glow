import assert from 'node:assert/strict'
import { isWorkPlanDayOff, WORK_PLAN_DAYS_OFF } from '../lib/work-plan-days-off'
import { seasonData } from '../lib/season-data-2026-27'
import { canChooseParticipation } from '../lib/work-plan'
// The compact client list must mirror the season data exactly.
const expected = new Set(seasonData.filter(a => a.type === 'off').map(a => a.date))
for (const activity of seasonData) if (canChooseParticipation(activity)) expected.delete(activity.date)
assert.deepEqual([...WORK_PLAN_DAYS_OFF].sort(), [...expected].sort())
import { dayValues,visible,type Entry } from '../lib/epc/model'
assert.equal(isWorkPlanDayOff('2026-09-13'),true)
assert.equal(isWorkPlanDayOff('2026-09-14'),false)
assert.equal(isWorkPlanDayOff('2040-01-01'),false)
const service:Entry={id:1,date:'2026-09-13',type:'manual-service',title:'Manuálne pridaná 1. služba',hours:'0',status:'manual',notes:'[epc-slot:service:1]',startTime:null,endTime:null}
const now={date:'2026-10-01',minutes:720}
assert.equal(visible(service,now),false)
assert.deepEqual(dayValues([service],service.date,now).services,[false,false])
assert.equal(visible({...service,date:'2026-09-14'},now),true)
const ip:Entry={...service,id:2,type:'individual',title:'Príprava',notes:null,startTime:'10:00',endTime:'14:00',hours:'4'}
assert.equal(visible(ip,now),true)
assert.equal(dayValues([service,ip],service.date,now).ranges[0],'10:00-14:00')
console.log('PDF days-off checks passed')
