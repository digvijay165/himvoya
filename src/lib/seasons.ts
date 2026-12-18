// Turns a guide's free-text "best time" note (for example "October · March" or
// "Spring · autumn") into the set of months (0 = January) that suit a visit.

export const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const monthPattern = new RegExp(`\\b(${monthNames.join('|')})\\b`, 'i')

const seasonRanges: Array<[RegExp, number, number]> = [
  [/early autumn/i, 8, 9],
  [/autumn/i, 8, 10],
  [/late spring/i, 3, 4],
  [/spring/i, 2, 4],
  [/summer/i, 5, 8],
  [/midwinter|winter/i, 11, 1],
  [/monsoon/i, 6, 8],
  [/cool(er)? (months|season)/i, 9, 1],
  [/dry(er)? (season|months)|drier months/i, 10, 3],
]

function fillRange(months: Set<number>, from: number, to: number) {
  let month = from
  months.add(month)
  while (month !== to) {
    month = (month + 1) % 12
    months.add(month)
  }
}

export function bestMonths(bestTime?: string): Set<number> | null {
  if (!bestTime) return null
  const clean = bestTime.replace(/\([^)]*\)/g, ' ')
  const tokens: Array<{ month: number } | { from: number; to: number }> = []
  for (const segment of clean.split('·')) {
    const monthMatch = segment.match(monthPattern)
    if (monthMatch) {
      tokens.push({ month: monthNames.findIndex((name) => name.toLowerCase() === monthMatch[1].toLowerCase()) })
      continue
    }
    // Words like "check monsoon conditions" are warnings, not seasons.
    if (/check|verify|avoid|closed?/i.test(segment)) continue
    const season = seasonRanges.find(([pattern]) => pattern.test(segment))
    if (season) tokens.push({ from: season[1], to: season[2] })
  }
  if (!tokens.length) return null

  const months = new Set<number>()
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]
    const next = tokens[index + 1]
    if ('month' in token) {
      if (next && 'month' in next) {
        fillRange(months, token.month, next.month)
        index += 1
      } else months.add(token.month)
    } else fillRange(months, token.from, token.to)
  }
  return months
}

export function goodInMonth(bestTime: string | undefined, month: number) {
  const months = bestMonths(bestTime)
  return months === null || months.has(month)
}

// A short label for cards: "October to March", or the first phrase of the note.
export function shortBestTime(bestTime?: string) {
  if (!bestTime) return ''
  const segments = bestTime.replace(/\([^)]*\)/g, '').split('·').map((segment) => segment.trim()).filter(Boolean)
  const leadingMonth = (value?: string) => value?.match(new RegExp(`^(?:mid-)?(${monthNames.join('|')})\\b`, 'i'))?.[1]
  const from = leadingMonth(segments[0])
  const to = leadingMonth(segments[1])
  if (from && to) return `${from} to ${to}`
  if (/^(spring|summer|autumn|winter)/i.test(segments[0] ?? '') && /^(early |late )?(spring|summer|autumn|winter)/i.test(segments[1] ?? '')) return `${segments[0]} and ${segments[1]}`
  return segments[0] ?? ''
}
