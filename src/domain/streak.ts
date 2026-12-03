import { addDays, dateRange, isScheduled, toDateKey, weekStart } from './date'
import type { Completion, DateKey, Routine } from './types'

export type CellState = 'full' | 'min' | 'pending' | 'empty'

export interface DaySummary {
  date: DateKey
  /** Scheduled routines done in full. */
  full: number
  /** Scheduled routines done with the minimum. */
  min: number
  /** Routines scheduled that day. */
  total: number
  /** True when the day is after today (nothing can be done yet). */
  future: boolean
}

type Done = 'full' | 'min'

/** Local calendar day a routine was created on. */
function createdDay(routine: Routine): DateKey {
  return toDateKey(new Date(routine.createdAt))
}

/** Completion status lookup for one routine: date -> status. */
function statusMap(routineId: string, completions: Completion[]): Map<DateKey, Completion['status']> {
  const map = new Map<DateKey, Completion['status']>()
  for (const c of completions) if (c.routineId === routineId) map.set(c.date, c.status)
  return map
}

function doneOf(status: Completion['status'] | undefined): Done | null {
  return status === 'full' || status === 'min' ? status : null
}

/**
 * First day that can matter for a routine: its creation day, or an earlier day
 * that already has a completion (e.g. imported history).
 */
function firstDay(routine: Routine, map: Map<DateKey, Completion['status']>): DateKey {
  let first = createdDay(routine)
  for (const d of map.keys()) if (d < first) first = d
  return first
}

/** What a day means for a streak. `off` days (not scheduled, before creation) are skipped over. */
export type DayKind = 'done' | 'miss' | 'off'

export interface StreakDay {
  date: DateKey
  kind: DayKind
}

/**
 * - none: no streak yet
 * - active: a streak is running and this week's joker is still unused
 * - joker: a streak is running and this week's joker was used
 * - ended: no running streak, but there was one before (best > 0)
 */
export type StreakState = 'none' | 'active' | 'joker' | 'ended'

export interface StreakInfo {
  /** Done days in the running streak. Joker days are forgiven, they do not add to it. */
  current: number
  /** Longest streak ever (same joker rule). Always >= current. */
  best: number
  /** Missed days the weekly joker forgave, oldest first. */
  jokerDays: DateKey[]
  /** The running streak survived a miss this Monday-Sunday week thanks to the joker. */
  jokerUsed: boolean
  state: StreakState
}

/**
 * The streak rule, shared by routines and the study target.
 *
 * Joker: in each Monday-Sunday week the first missed day does not break the
 * streak (it is forgiven and adds nothing); a second miss in the same week
 * breaks it. A miss while no streak is running has nothing to protect, so it
 * does not spend the week's joker. Today is never judged: if it is not done yet
 * it is ignored. `days` must be ascending; days after `today` are ignored.
 */
export function evaluateStreak(
  days: StreakDay[],
  today: DateKey,
  /** Called after each done day with the streak length it reaches. */
  onRun?: (run: number, date: DateKey) => void,
): StreakInfo {
  let run = 0
  let best = 0
  let week = ''
  let jokerSpent = false
  const jokerDays: DateKey[] = []
  for (const { date, kind } of days) {
    if (date > today) break
    if (kind === 'off') continue
    const wk = weekStart(date)
    if (wk !== week) {
      week = wk
      jokerSpent = false
    }
    if (kind === 'done') {
      run++
      if (run > best) best = run
      onRun?.(run, date)
    } else if (date === today || run === 0) {
      continue
    } else if (!jokerSpent) {
      jokerSpent = true
      jokerDays.push(date)
    } else {
      run = 0
    }
  }
  const thisWeek = weekStart(today)
  const jokerUsed = run > 0 && jokerDays.some((d) => weekStart(d) === thisWeek)
  const state: StreakState = run > 0 ? (jokerUsed ? 'joker' : 'active') : best > 0 ? 'ended' : 'none'
  return { current: run, best, jokerDays, jokerUsed, state }
}

/**
 * One `StreakDay` per day of [from, today] for a routine. `from` defaults to the
 * routine's creation day. Unscheduled days and days before the routine existed are
 * `off`; a done entry on an unscheduled day does not count.
 */
export function routineStreakDays(
  routine: Routine,
  statusOf: (date: DateKey) => Completion['status'] | undefined,
  today: DateKey,
  from?: DateKey,
): StreakDay[] {
  // A broken createdAt must not turn every day into "before the routine existed".
  const createdAt = new Date(routine.createdAt)
  const created = Number.isNaN(createdAt.getTime()) ? '0001-01-01' : toDateKey(createdAt)
  const first = from !== undefined ? from : created
  const days: StreakDay[] = []
  for (let day = first; day <= today; day = addDays(day, 1)) {
    if (!isScheduled(routine, day)) days.push({ date: day, kind: 'off' })
    else if (doneOf(statusOf(day))) days.push({ date: day, kind: 'done' })
    else days.push({ date: day, kind: day < created ? 'off' : 'miss' })
  }
  return days
}

/** Streak of one routine from a status lookup (see `routineStreakDays` for `from`). */
export function routineStreakInfo(
  routine: Routine,
  statusOf: (date: DateKey) => Completion['status'] | undefined,
  today: DateKey,
  from?: DateKey,
): StreakInfo {
  return evaluateStreak(routineStreakDays(routine, statusOf, today, from), today)
}

/** Current and best streak, joker days and joker state of a routine. */
export function streakInfo(routine: Routine, completions: Completion[], today: DateKey): StreakInfo {
  const map = statusMap(routine.id, completions)
  const first = firstDay(routine, map)
  return routineStreakInfo(routine, (d) => map.get(d), today, first)
}

/**
 * Consecutive scheduled done days, counting back from today, with the weekly joker
 * (see `evaluateStreak`). Unscheduled days are skipped over. A scheduled today that
 * is not done yet is ignored.
 */
export function currentStreak(routine: Routine, completions: Completion[], today: DateKey): number {
  return streakInfo(routine, completions, today).current
}

/** Longest streak up to today, with the same joker rule. */
export function bestStreak(routine: Routine, completions: Completion[], today: DateKey): number {
  return streakInfo(routine, completions, today).best
}

/**
 * One state per day in [from, to]. Unscheduled days, days before the routine
 * existed, future days and skipped days are `empty`; today not yet done is `pending`.
 */
export function cellStates(
  routine: Routine,
  completions: Completion[],
  from: DateKey,
  to: DateKey,
  today: DateKey,
): CellState[] {
  const map = statusMap(routine.id, completions)
  const created = createdDay(routine)
  return dateRange(from, to).map((day): CellState => {
    if (day > today || !isScheduled(routine, day)) return 'empty'
    const done = doneOf(map.get(day))
    if (done) return done
    if (day < created) return 'empty'
    if (day === today && map.get(day) === undefined) return 'pending'
    return 'empty'
  })
}

/** Per-day totals for the seven days starting at `weekStart` (a Monday). */
export function weekSummary(
  routines: Routine[],
  completions: Completion[],
  weekStart: DateKey,
  today: DateKey,
): DaySummary[] {
  const maps = routines.map((r) => ({ r, created: createdDay(r), map: statusMap(r.id, completions) }))
  return dateRange(weekStart, addDays(weekStart, 6)).map((date) => {
    const out: DaySummary = { date, full: 0, min: 0, total: 0, future: date > today }
    for (const { r, created, map } of maps) {
      if (!isScheduled(r, date) || date < created) continue
      out.total++
      const done = doneOf(map.get(date))
      if (done === 'full') out.full++
      else if (done === 'min') out.min++
    }
    return out
  })
}

/**
 * Share (0..1) of scheduled routine-days in [from, to] that are done. Days before
 * a routine existed are ignored. Pass `to` = today to avoid counting future days.
 */
export function completionRate(
  routines: Routine[],
  completions: Completion[],
  from: DateKey,
  to: DateKey,
): number {
  let scheduled = 0
  let done = 0
  const days = dateRange(from, to)
  for (const r of routines) {
    const map = statusMap(r.id, completions)
    const created = createdDay(r)
    for (const day of days) {
      if (!isScheduled(r, day) || day < created) continue
      scheduled++
      if (doneOf(map.get(day))) done++
    }
  }
  return scheduled === 0 ? 0 : done / scheduled
}
