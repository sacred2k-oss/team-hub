import { addDays, mondayOf, todayIn } from './dates'
import type { Checkin } from './types'

/** Weeks in a row with a check-in (this week counts if already written). */
export function streak(checkins: Checkin[], emails: string[], timeZone: string) {
  const weeks = new Set(
    // a week counts when every listed person wrote one
    [...new Set(checkins.map((c) => c.week_start))].filter((w) =>
      emails.every((e) => checkins.some((c) => c.member_email === e && c.week_start === w)),
    ),
  )
  let w = mondayOf(todayIn(timeZone))
  if (!weeks.has(w)) w = addDays(w, -7)
  let n = 0
  while (weeks.has(w)) {
    n++
    w = addDays(w, -7)
  }
  return n
}
