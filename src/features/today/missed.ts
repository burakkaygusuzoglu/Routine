import { addDays, isScheduled, toDateKey } from '../../domain/date'
import type { Completion, DateKey, Routine } from '../../domain/types'
import { doneKey, routineStreakDetail, type DoneMap } from './streak'

const isDone = (s: Completion['status'] | undefined) => s === 'full' || s === 'min'

/** Gentle line shown instead of the usual subtitle. Never blaming. */
export const MISSED_LINE = 'Dün olmadı · bugün minimum yeter'
export const MISSED_JOKER_LINE = 'Joker kullanıldı · bugün minimum yeter'
export const MISSED_ENDED_LINE = 'Seri durdu · bugün yeniden başla'

/**
 * "Never miss twice": the routine was scheduled yesterday, was not done then,
 * and is still pending today (no entry yet; a deliberate skip today is not pending).
 * Routines created after yesterday are never flagged.
 */
export function missedYesterday(routine: Routine, done: DoneMap, today: DateKey): boolean {
  const yesterday = addDays(today, -1)
  if (!isScheduled(routine, today) || !isScheduled(routine, yesterday)) return false
  if (done.get(doneKey(routine.id, today)) !== undefined) return false
  if (isDone(done.get(doneKey(routine.id, yesterday)))) return false
  const created = new Date(routine.createdAt)
  if (!Number.isNaN(created.getTime()) && toDateKey(created) > yesterday) return false
  return true
}

/**
 * The kind line for a routine flagged by `missedYesterday`:
 * - the weekly joker covered yesterday: the streak goes on
 * - yesterday ended a running streak: start again today
 * - otherwise nothing was at stake: just "minimum is enough"
 */
export function missedLine(routine: Routine, done: DoneMap, today: DateKey): string {
  const yesterday = addDays(today, -1)
  const now = routineStreakDetail(routine, done, today)
  if (now.current > 0 && now.jokerDays.includes(yesterday)) return MISSED_JOKER_LINE
  // Same history seen from yesterday (which is then still "in progress").
  const before = routineStreakDetail(routine, done, yesterday)
  if (now.current === 0 && before.current > 0) return MISSED_ENDED_LINE
  return MISSED_LINE
}
