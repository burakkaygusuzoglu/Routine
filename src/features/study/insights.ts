import { addDays } from '../../domain/date'
import { evaluateStreak, type StreakDay, type StreakInfo } from '../../domain/streak'
import type { DateKey, StudyEntry } from '../../domain/types'
import { elapsedMs } from './logic'
import type { StudyDay } from '../../domain/types'

const MIN_MS = 60_000

export interface SubjectMinutes {
  /** null: notes without a subject ("Konusuz"). */
  subject: string | null
  minutes: number
}

/** Minutes per subject from notes that carry a duration; biggest first, "Konusuz" last on ties. */
export function minutesBySubject(entries: StudyEntry[]): SubjectMinutes[] {
  const sums = new Map<string | null, number>()
  for (const e of entries) {
    if (!e.minutes || e.minutes <= 0) continue
    const key = e.subject?.trim() ? e.subject : null
    sums.set(key, (sums.get(key) ?? 0) + e.minutes)
  }
  return [...sums]
    .map(([subject, minutes]) => ({ subject, minutes }))
    .sort((a, b) => b.minutes - a.minutes || (a.subject === null ? 1 : b.subject === null ? -1 : 0))
}

/**
 * Study-target streak with the weekly joker (same rule as routines, see
 * `evaluateStreak`): a day counts when its time reached the target; the first
 * missed day of each Monday-Sunday week is forgiven, a second one breaks the
 * streak. Today is never judged while it is in progress. Days before the first
 * study log are not misses. A session started yesterday and still running counts
 * for yesterday because elapsedMs includes the running stretch.
 */
export function studyStreakInfo(
  studyOf: (date: DateKey) => StudyDay | undefined,
  today: DateKey,
  now: number,
  maxDays = 400,
): StreakInfo {
  const met = (date: DateKey) => {
    const s = studyOf(date)
    return !!s && s.targetMin > 0 && elapsedMs(s, now) >= s.targetMin * MIN_MS
  }
  const days: StreakDay[] = []
  let started = false
  for (let i = maxDays - 1; i >= 0; i--) {
    const date = addDays(today, -i)
    if (!started && studyOf(date) !== undefined) started = true
    days.push({ date, kind: met(date) ? 'done' : started ? 'miss' : 'off' })
  }
  return evaluateStreak(days, today)
}

/** Consecutive days that reached the target, joker included (see studyStreakInfo). */
export function studyStreak(
  studyOf: (date: DateKey) => StudyDay | undefined,
  today: DateKey,
  now: number,
  maxDays = 400,
): number {
  return studyStreakInfo(studyOf, today, now, maxDays).current
}

/** How many break points of the current stretch have passed (0 when off or paused). */
export function breaksPassed(runningSince: number | null, breakMin: number | undefined, now: number): number {
  if (runningSince === null || !breakMin || breakMin <= 0 || now < runningSince) return 0
  return Math.floor((now - runningSince) / (breakMin * MIN_MS))
}
