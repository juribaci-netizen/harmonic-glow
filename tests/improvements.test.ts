import assert from 'node:assert/strict'
import {
  submissionChecklist, checklistReady, parsePlanEmail, diffPlanLines,
  snapshotActivities, changedSince, nextService, statsByMonth, closeReminderDue,
} from '../lib/improvements'

const report = {
  fullName: 'Test User', ensemble: 'orchester' as const,
  signatureData: 'data:image/png;base64,test', entries: [],
  weeklyTotals: [{ weekStart: '2026-12-07', totalHours: 40 }],
}
assert.equal(checklistReady(submissionChecklist(report)), true)
assert.equal(checklistReady(submissionChecklist({ ...report, signatureData: null })), false)
// A week under 40 h is a warning only, never a block.
const under = submissionChecklist({ ...report, weeklyTotals: [{ weekStart: '2026-12-07', totalHours: 32 }] })
assert.equal(checklistReady(under), true)
assert(under.some(i => i.level === 'warn' && i.label.includes('40')))
// Undecided participation warns.
const undecided = submissionChecklist({ ...report, entries: [{ id: 1, date: '2026-12-10', type: 'concert', title: 'K', hours: '0', status: 'unconfirmed', notes: null, startTime: '19:00', endTime: null }] })
assert(undecided.some(i => i.level === 'warn' && i.label.includes('Hrám')))

// Parser: real SF e-mail formats from December 2026.
const parsed = parsePlanEmail([
  'Pondelok 7. 12.: 9-13 Bonis, Dvořák',
  '15.12. 9.00-13.00 Gemrot, Mozart',
  '31.12.2026 o 15:15 na pódiu, hymna pre TV',
  'riadok bez dátumu a času',
].join('\n'), 2026)
assert.equal(parsed.length, 3)
assert.deepEqual([parsed[0].date, parsed[0].startTime, parsed[0].endTime], ['2026-12-07', '09:00', '13:00'])
assert.deepEqual([parsed[1].date, parsed[1].startTime, parsed[1].endTime], ['2026-12-15', '09:00', '13:00'])
assert.equal(parsed[2].kind, 'recording')
assert.equal(parsed[2].startTime, '15:15')

const existing = [{ id: 1, date: '2026-12-07', type: 'rehearsal', startTime: '09:00', endTime: '13:00', title: 'Skúška' },
  { id: 2, date: '2026-12-15', type: 'rehearsal', startTime: '10:00', endTime: '13:00', title: 'Skúška' }]
const diff = diffPlanLines(parsed, existing)
assert.deepEqual(diff.map(d => d.status), ['same', 'changed', 'new'])

// What changed
const snap = snapshotActivities(existing)
assert.equal(changedSince(snap, existing).changed.length, 0)
const moved = [{ ...existing[0], startTime: '08:00' }, existing[1],
  { id: 3, date: '2026-12-20', type: 'concert', startTime: '19:00', endTime: null, title: 'Koncert' }]
const delta = changedSince(snap, moved)
assert.equal(delta.changed.length, 1)
assert.equal(delta.added.length, 1)

// Next service skips past and cancelled, keeps tour as-is for display layer.
assert.equal(nextService(moved, '2026-12-07', 14 * 60)?.id, 2)
assert.equal(nextService(moved, '2026-12-21', 0), null)

// Stats
const stats = statsByMonth([...moved,
  { id: 4, date: '2026-12-24', type: 'off', startTime: null, endTime: null, title: 'Voľno' },
  { id: 5, date: '2027-01-05', type: 'concert', startTime: '19:00', endTime: '21:00', title: 'Zájazd Praha' }])
assert.equal(stats[0].month, '2026-12')
assert.equal(stats[0].daysOff, 1)
assert.equal(stats[1].tours, 1)
assert.equal(stats[1].hours, 2)

// Monthly close reminder window
assert.equal(closeReminderDue(2026, 11, '2026-12-15'), false)
assert.equal(closeReminderDue(2026, 11, '2026-12-30'), true)
assert.equal(closeReminderDue(2026, 11, '2027-01-02'), true)

console.log('Improvements checks passed')
