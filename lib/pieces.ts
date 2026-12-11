// Short "which piece is played today" line for plan/calendar rows.
// The rozpis skúšania breakdown lives in notes (order, sometimes times);
// the program field lists the whole program. Prefer the breakdown.

const clean = (value: string | null | undefined) =>
  (value ?? "").replace(/\s+/g, " ").trim()

/** "W. A. Mozart" -> "Mozart", "Mel Bonis" -> "Bonis", "Németh-Šamorínsky" stays. */
function shortComposer(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length <= 1) return name.trim()
  // Keep two-word names that are not initial+name (e.g. "Mel Bonis" is fine
  // as "Bonis"; initials like "J. L. Bella" collapse to the surname).
  return words[words.length - 1]
}

function shortPiece(piece: string) {
  const text = piece
    .replace(/\([^)]*\)/g, "") // drop "(výber z baletu …)", "(premiéra)"
    .replace(/\s+/g, " ")
    .replace(/[.\s]+$/, "")
    .trim()
  return text.length > 42 ? text.slice(0, 41).trimEnd() + "…" : text
}

/** Breakdown from notes: timed blocks, or an explicit playing order. */
export function breakdownLine(notes: string | null | undefined): string | null {
  const text = clean(notes)
  if (!text) return null

  // "9:00–12:00 Holst všetci; 13:30–16:30 Holst (pokračovanie), Poulenc."
  const timed = [...text.matchAll(/(\d{1,2}:\d{2})\s*[–—-]\s*(\d{1,2}:\d{2})\s+([^;.]+)/g)]
    .map(match => {
      const what = match[3]
        .replace(/\([^)]*\)/g, "")
        .replace(/\bvšetci\b/gi, "")
        .replace(/\s+/g, " ")
        .replace(/\s+,/g, ",")
        .replace(/[,\s]+$/, "")
        .trim()
      return what ? `${match[1]}–${match[2]} ${what}` : null
    })
    .filter(Boolean) as string[]
  if (timed.length) return timed.join(" · ")

  // "Poradie skúšky: Čajkovskij, Dohnányi, Németh-Šamorínsky (bez sólistu)."
  // "Poradie generálky: 1. Holst, 2. Poulenc. Na koncerte Poulenc, Holst."
  // "Skúška: Bonis, Dvořák."
  const orderMatch = text.match(/(?:Poradie(?:\s+[^\s:]+)?|Skúška)\s*:\s*(.+)/i)
  if (orderMatch) {
    // End at the next sentence, but numbered items ("1. Holst, 2. Poulenc")
    // contain periods that are not sentence ends.
    const order = orderMatch[1].replace(/(^|,)\s*\d+\.\s*/g, "$1 ").split(/\.\s+(?=[A-ZÁČĎÉÍĽĹŇÓŔŠŤÚÝŽ])/)[0]
    const pieces = order
      .split(",")
      .map(part => part.replace(/^\s*\d+\.\s*/, "").replace(/\([^)]*\)/g, "").replace(/[.\s]+$/, "").trim())
      .filter(Boolean)
    if (pieces.length) return pieces.join(" → ")
  }
  return null
}

/** Pieces from the program field: "Composer: Piece; Composer: Piece." */
export function programPiecesLine(program: string | null | undefined): string | null {
  const text = clean(program).replace(/\.$/, "")
  if (!text) return null
  const parts = text.split(";").map(part => part.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim()).filter(Boolean)
  const labels = parts.map(part => {
    const colon = part.indexOf(":")
    if (colon > 0) {
      const composer = shortComposer(part.slice(0, colon))
      const rest = part.slice(colon + 1).trim()
      // "Štefan Margita 70: Mozart, Čajkovskij, …" — the list is the pieces.
      if (rest.includes(",")) return rest.split(",").map(name => name.trim()).filter(Boolean).join(" · ")
      const piece = shortPiece(rest)
      return piece ? `${composer}: ${piece}` : composer
    }
    return shortPiece(part)
  }).filter(Boolean)
  if (!labels.length) return null
  const line = labels.join(" · ")
  return line.length > 140 ? line.slice(0, 139).trimEnd() + "…" : line
}

/** The line shown directly on a service row. Breakdown wins over program. */
export function piecesLine(
  program: string | null | undefined,
  notes: string | null | undefined,
): string | null {
  return breakdownLine(notes) ?? programPiecesLine(program)
}
