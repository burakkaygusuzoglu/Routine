import { toDateKey } from '../../domain/date'
import { evaluateStreak, routineStreakDays } from '../../domain/streak'
import type { Completion, DateKey, Routine } from '../../domain/types'

/** Streak lengths (in scheduled days) that are worth a small celebration. */
export const MILESTONES = [7, 21, 30, 66, 100] as const

export interface NextMilestone {
  /** The milestone being worked towards. */
  target: number
  /** Scheduled days still needed to reach it (at least 1). */
  remaining: number
}

/** The first milestone above `streak`, or null once the last one is passed. */
export function nextMilestone(streak: number): NextMilestone | null {
  const target = MILESTONES.find((m) => m > streak)
  return target === undefined ? null : { target, remaining: target - streak }
}

/** "Hedef 66 gün · 12 kaldı", or null when every milestone is reached. */
export function nextMilestoneText(streak: number): string | null {
  const next = nextMilestone(streak)
  return next ? `Hedef ${next.target} gün · ${next.remaining} kaldı` : null
}

export interface ReachedMilestone {
  days: number
  /** The day the routine first held a streak of this length. */
  date: DateKey
}

/**
 * Milestones the routine's best streak has reached, each with the day it was
 * first reached. Uses the same rules as `bestStreak`, weekly joker included: only
 * scheduled days count, unscheduled days are skipped over, the first miss of a
 * week is forgiven, and a scheduled today that is not done yet does not break a run.
 */
export function reachedMilestones(routine: Routine, completions: Completion[], today: DateKey): ReachedMilestone[] {
  const status = new Map<DateKey, Completion['status']>()
  let first = toDateKey(new Date(routine.createdAt))
  for (const c of completions) {
    if (c.routineId !== routine.id) continue
    status.set(c.date, c.status)
    if ((c.status === 'full' || c.status === 'min') && c.date < first) first = c.date
  }
  const reached: ReachedMilestone[] = []
  evaluateStreak(routineStreakDays(routine, (d) => status.get(d), today, first), today, (run, date) => {
    if (reached.length < MILESTONES.length && run === MILESTONES[reached.length]) reached.push({ days: run, date })
  })
  return reached
}
