import assert from 'node:assert/strict'
import { submissionIssues } from '../lib/epc/submission-validation'
const base={fullName:'Test User',ensemble:'orchester' as const,signatureData:'data:image/png;base64,test',entries:[],weeklyTotals:['2026-08-31','2026-09-07','2026-09-14','2026-09-21','2026-09-28'].map(weekStart=>({weekStart,totalHours:40}))}
const issues=(patch:Partial<typeof base>)=>submissionIssues({...base,...patch},2026,8)
assert.equal(issues({}).length,0)
for(const totalHours of [30,38,38.5,39.5,40,42,NaN])assert.equal(issues({weeklyTotals:base.weeklyTotals.map(w=>({...w,totalHours}))}).length,0)
assert(issues({fullName:' '}).some(x=>x.includes('meno')))
assert(submissionIssues({...base,ensemble:null,signatureData:null},2026,8).length===2)
assert.equal(issues({weeklyTotals:[]}).length,0)
const entry={id:1,date:'2020-09-01',type:'individual',title:'IP',hours:'2',status:'manual',notes:null,startTime:'09:00',endTime:'11:00'}
assert.equal(submissionIssues({...base,entries:[entry]},2026,8).length,0)
assert(submissionIssues({...base,entries:[{...entry,endTime:null}]},2026,8).some(x=>x.includes('časy')))
assert(submissionIssues({...base,entries:[{...entry,hours:'3'}]},2026,8).some(x=>x.includes('časy')))
assert(submissionIssues({...base,entries:[entry,{...entry,id:2}]},2026,8).some(x=>x.includes('prekrývajú')))
assert.equal(submissionIssues({...base,entries:[{...entry,date:'2200-09-01',status:'auto'}]},2026,8).length,0)
console.log('Submission validation checks passed')
// Concert without a published end time counts as 3 h and must not block sending.
const concert={id:3,date:'2026-09-23',type:'concert',title:'Koncert',hours:'3',status:'auto',notes:null,startTime:'19:30',endTime:null}
assert.equal(submissionIssues({...base,entries:[concert]},2026,8).length,0)
assert(submissionIssues({...base,entries:[{...concert,hours:'2'}]},2026,8).some(x=>x.includes('časy')))
assert(submissionIssues({...base,entries:[concert,{...entry,id:4,date:concert.date,startTime:'20:00',endTime:'21:00'}]},2026,8).some(x=>x.includes('prekrývajú')))
console.log('Concert without end time checks passed')
