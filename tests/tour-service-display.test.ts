import assert from 'node:assert/strict'
import { displayActivity, isTourService, plannedHours, serviceDisplayTitle, workProgramDisplayTitle } from '../lib/work-plan'
import { seasonData } from '../lib/season-data-2026-27'

const train = seasonData.find(activity => activity.title === 'Cesta vlakom Bratislava – Praha')
assert.ok(train)
assert.equal(isTourService(train), true)
assert.equal(serviceDisplayTitle(train), 'Zájazd')
// Display simplification must not change internal times or hour counting.
assert.equal(train.startTime, '07:40')
assert.equal(train.endTime, '12:23')
assert.equal(plannedHours(train.startTime, train.endTime), 5)
assert.deepEqual(displayActivity(train), {
  ...train,
  title: 'Zájazd',
  conductor: null,
  venue: null,
  program: null,
  notes: null,
})
assert.equal(train.title, 'Cesta vlakom Bratislava – Praha')

for (const title of [
  'Odjazd do Prahy / zvuková skúška',
  'Odjazd do Bratislavy',
  'Zájazd — Viedeň',
  'Cesta autobusom Bratislava – Praha',
]) {
  assert.equal(serviceDisplayTitle({ title, type: 'other' }), 'Zájazd', title)
}

assert.equal(
  workProgramDisplayTitle('Koncert v Prahe', { title: 'Odjazd do Prahy / zvuková skúška', type: 'other' }),
  'Zájazd',
)
assert.equal(workProgramDisplayTitle(train.title, train), 'Zájazd')
assert.equal(workProgramDisplayTitle('Vianočné koncerty', train), 'Vianočné koncerty')

// Services that merely happen on tour, repertoire containing “Cesta”,
// and a day off after a tour keep their own labels.
for (const activity of [
  { title: 'Skúška', type: 'rehearsal' },
  { title: '1. koncert', type: 'concert' },
  { title: 'Skúška – vianočné koncerty', type: 'rehearsal' },
  { title: 'Voľno po zájazde', type: 'off' },
]) {
  assert.equal(isTourService(activity), false, activity.title)
  assert.equal(serviceDisplayTitle(activity), activity.title)
}

console.log('Tour service display checks passed')
