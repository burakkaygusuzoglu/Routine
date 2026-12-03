import { addDays } from '../../domain/date'
import { routineStreakInfo, type StreakInfo } from '../../domain/streak'
import type { Completion, DateKey, Routine } from '../../domain/types'

/** How far back the streak and dots look. Keep in sync with the data TodayPage loads. */
export const LOOKBACK_DAYS = 400

export type DoneMap = Map<string, Completion['status']>

export const doneKey = (routineId: string, date: DateKey) => `${routineId}|${date}`

export function toDoneMap(completions: Completion[]): DoneMap {
  return new Map(completions.map((c) => [doneKey(c.routineId, c.date), c.status]))
}

/** Streak of a routine with the weekly joker (see domain/streak.ts `evaluateStreak`). */
export function routineStreakDetail(routine: Routine, done: DoneMap, today: DateKey): StreakInfo {
  return routineStreakInfo(routine, (d) => done.get(doneKey(routine.id, d)), today, addDays(today, -(LOOKBACK_DAYS - 1)))
}

/**
 * Consecutive scheduled done days, counting back from `today`. The first missed day
 * of each Monday-Sunday week is forgiven (joker); a second one breaks the streak.
 * Unscheduled days are skipped. A scheduled but not-yet-done today is ignored.
 */
export function routineStreak(routine: Routine, done: DoneMap, today: DateKey): number {
  return routineStreakDetail(routine, done, today).current
}
