import assert from "node:assert/strict"
import { breakdownLine, piecesLine, programPiecesLine } from "../lib/pieces"

// Timed rozpis skúšania blocks from notes.
assert.equal(
  breakdownLine("9:00–12:00 Holst všetci; 13:30–16:30 Holst (pokračovanie), Poulenc."),
  "9:00–12:00 Holst · 13:30–16:30 Holst, Poulenc",
)
// Playing order from notes.
assert.equal(
  breakdownLine("Sólista: Marek Vrábel, organ. Poradie skúšky: Čajkovskij, Dohnányi, Németh-Šamorínsky (bez sólistu). Obsadenie sláčikov: 14, 12, 10, 8, 7 celý koncert."),
  "Čajkovskij → Dohnányi → Németh-Šamorínsky",
)
assert.equal(
  breakdownLine("Poradie generálky: 1. Holst, 2. Poulenc. Na koncerte Poulenc, Holst."),
  "Holst → Poulenc",
)
assert.equal(
  breakdownLine("Sólisti: Marián Lapšanský, Matej Arendárik, klavír. Skúška: Bonis, Dvořák. Obsadenie sláčikov: Bonis, Dvořák 14, 12, 10, 8, 7; Poulenc 12, 10, 8, 6, 5."),
  "Bonis → Dvořák",
)
assert.equal(breakdownLine("Len sláčiky. Obsadenie sláčikov 14, 12, 10, 8, 7 v oboch skladbách."), null)
assert.equal(breakdownLine(null), null)

// Program field shortened to composer + piece.
assert.equal(
  programPiecesLine("Mel Bonis: Trois femmes de légendes; Poulenc: Koncert pre dva klavíry; Dvořák: Symfónia č. 5 F dur."),
  "Bonis: Trois femmes de légendes · Poulenc: Koncert pre dva klavíry · Dvořák: Symfónia č. 5 F dur",
)
assert.equal(
  programPiecesLine("W. A. Mozart: Vesperae solennes de Dominica KV 321; Jiří Gemrot: Cesta adventem (premiéra); prídavok Tichá noc."),
  "Mozart: Vesperae solennes de Dominica KV 321 · Gemrot: Cesta adventem · prídavok Tichá noc",
)
assert.equal(programPiecesLine("Čajkovskij; Dohnányi."), "Čajkovskij · Dohnányi")
assert.equal(
  programPiecesLine("Štefan Margita 70: Mozart, Čajkovskij, Verdi, Cilea, Wagner, Bernstein, Gershwin, Dvořák, Smetana, Janáček; prídavky Lehár, Verdi."),
  "Mozart · Čajkovskij · Verdi · Cilea · Wagner · Bernstein · Gershwin · Dvořák · Smetana · Janáček · prídavky Lehár, Verdi",
)
assert.equal(programPiecesLine(null), null)

// Breakdown wins over the full program for that day.
assert.equal(
  piecesLine("Mel Bonis; Poulenc; Dvořák.", "Skúška: Bonis, Dvořák."),
  "Bonis → Dvořák",
)
assert.equal(piecesLine("Poulenc: Koncert pre dva klavíry.", null), "Poulenc: Koncert pre dva klavíry")
assert.equal(piecesLine(null, null), null)

console.log("pieces: ok")
