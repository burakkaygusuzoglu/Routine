import { describe, expect, it } from 'vitest'
import { bestStreak, cellStates, completionRate, currentStreak, evaluateStreak, streakInfo, weekSummary } from './streak'
import type { Completion, CompletionStatus, DateKey, Routine } from './types'

// 2026-11-14 is a Saturday.
const TODAY = '2026-11-14'

function routine(over: Partial<Routine> = {}): Routine {
  return {
    id: 'r1',
    name: 'Test',
    color: 'amber',
    minText: 'min',
    anchor: 'fixed',
    fixedTime: '10:00',
    offsetMin: 0,
    days: [0, 1, 2, 3, 4, 5, 6],
    calendarAlarm: false,
    sort: 0,
    createdAt: new Date(2026, 0, 1, 9, 0).toISOString(),
    archivedAt: null,
    ...over,
  }
}

function comp(date: DateKey, status: CompletionStatus = 'full', routineId = 'r1'): Completion {
  return { id: `${routineId}|${date}`, routineId, date, status, at: '' }
}

describe('currentStreak', () => {
  it('is 0 with empty history', () => {
    expect(currentStreak(routine(), [], TODAY)).toBe(0)
  })
  it('ignores a pending today', () => {
    const c = [comp('2026-11-13'), comp('2026-11-12')]
    expect(currentStreak(routine(), c, TODAY)).toBe(2)
  })
  it('counts today when done', () => {
    const c = [comp('2026-11-14', 'min'), comp('2026-11-13')]
    expect(currentStreak(routine(), c, TODAY)).toBe(2)
  })
  it('stops at a second gap in the same week', () => {
    // Mon 9 and Tue 10 were missed before any streak existed (no joker spent), so 11-13 count.
    const c = [comp('2026-11-13'), comp('2026-11-12'), comp('2026-11-11')]
    expect(currentStreak(routine(), c, TODAY)).toBe(3)
    const gap = [comp('2026-11-13'), comp('2026-11-11')] // 12 forgiven, 10 breaks
    expect(currentStreak(routine(), gap, TODAY)).toBe(2)
    const two = [comp('2026-11-13'), comp('2026-11-10')] // 12 forgiven, 11 breaks
    expect(currentStreak(routine(), two, TODAY)).toBe(1)
  })
  it('counts min as done', () => {
    const c = [comp('2026-11-13', 'min'), comp('2026-11-12', 'full')]
    expect(currentStreak(routine(), c, TODAY)).toBe(2)
  })
  it('treats skipped as a miss: the first is forgiven, the second breaks', () => {
    const c = [comp('2026-11-13'), comp('2026-11-12', 'skipped'), comp('2026-11-11')]
    expect(currentStreak(routine(), c, TODAY)).toBe(2)
    const two = [comp('2026-11-13'), comp('2026-11-12', 'skipped'), comp('2026-11-11', 'skipped'), comp('2026-11-10')]
    expect(currentStreak(routine(), two, TODAY)).toBe(1)
  })
  it('skips over unscheduled days', () => {
    // Mon/Wed/Fri only. Fri 13th, Wed 11th, Mon 9th done; Sat/Thu/Tue are off.
    const r = routine({ days: [0, 2, 4] })
    const c = [comp('2026-11-13'), comp('2026-11-11'), comp('2026-11-09')]
    expect(currentStreak(r, c, TODAY)).toBe(3)
  })
  it('does not count completions on unscheduled days', () => {
    const r = routine({ days: [0, 2, 4] })
    expect(currentStreak(r, [comp('2026-11-12'), comp('2026-11-13')], TODAY)).toBe(1)
  })
  it('does not break before the routine was created', () => {
    const r = routine({ createdAt: new Date(2026, 10, 12, 8).toISOString() })
    const c = [comp('2026-11-13'), comp('2026-11-12')]
    expect(currentStreak(r, c, TODAY)).toBe(2)
  })
  it('ignores other routines', () => {
    expect(currentStreak(routine(), [comp('2026-11-13', 'full', 'other')], TODAY)).toBe(0)
  })
})

describe('bestStreak', () => {
  it('is 0 with empty history', () => {
    expect(bestStreak(routine(), [], TODAY)).toBe(0)
  })
  it('finds the longest past run', () => {
    const c = [comp('2026-11-01'), comp('2026-11-02'), comp('2026-11-03'), comp('2026-11-13')]
    expect(bestStreak(routine(), c, TODAY)).toBe(3)
  })
  it('lets a pending today extend but not break a run', () => {
    expect(bestStreak(routine(), [comp('2026-11-12'), comp('2026-11-13')], TODAY)).toBe(2)
  })
  it('skipped is forgiven once per week, min counts', () => {
    // Week Nov 2-8: 2 skipped (joker), 3 min, 4 done, then 5 missed again and breaks.
    const c = [comp('2026-11-01'), comp('2026-11-02', 'skipped'), comp('2026-11-03', 'min'), comp('2026-11-04')]
    expect(bestStreak(routine(), c, TODAY)).toBe(3)
    const two = [...c, comp('2026-11-06')]
    expect(bestStreak(routine(), two, TODAY)).toBe(3)
  })
  it('skips unscheduled days', () => {
    const r = routine({ days: [0, 2, 4] })
    const c = [comp('2026-11-02'), comp('2026-11-04'), comp('2026-11-06')]
    expect(bestStreak(r, c, TODAY)).toBe(3)
  })
  it('does not break before creation', () => {
    const r = routine({ createdAt: new Date(2026, 10, 10, 8).toISOString() })
    expect(bestStreak(r, [comp('2026-11-10'), comp('2026-11-11')], TODAY)).toBe(2)
  })
})

// Week Mon 2026-11-02 .. Sun 2026-11-08, previous week ends Sun 2026-11-01.
const days = (spec: Record<DateKey, 'd' | 'm' | '-'>): { date: DateKey; kind: 'done' | 'miss' | 'off' }[] =>
  Object.entries(spec).map(([date, k]) => ({ date, kind: k === 'd' ? 'done' : k === 'm' ? 'miss' : 'off' }))

describe('evaluateStreak (weekly joker)', () => {
  it('forgives the first miss of a week and shows joker state', () => {
    const info = evaluateStreak(days({ '2026-11-09': 'd', '2026-11-10': 'm', '2026-11-11': 'd' }), '2026-11-11')
    expect(info).toEqual({ current: 2, best: 2, jokerDays: ['2026-11-10'], jokerUsed: true, state: 'joker' })
  })
  it('breaks on the second miss of the same week', () => {
    const info = evaluateStreak(
      days({ '2026-11-09': 'd', '2026-11-10': 'm', '2026-11-11': 'd', '2026-11-12': 'm', '2026-11-13': 'd' }),
      TODAY,
    )
    expect(info.current).toBe(1)
    expect(info.best).toBe(2)
    expect(info.jokerDays).toEqual(['2026-11-10'])
  })
  it('gives a fresh joker every Monday', () => {
    const info = evaluateStreak(
      days({
        '2026-11-06': 'd', // Fri
        '2026-11-07': 'm', // Sat: joker of week Nov 2-8
        '2026-11-08': 'd', // Sun
        '2026-11-09': 'm', // Mon: joker of the new week
        '2026-11-10': 'd',
      }),
      '2026-11-10',
    )
    expect(info.current).toBe(3)
    expect(info.jokerDays).toEqual(['2026-11-07', '2026-11-09'])
  })
  it('does not carry a joker across Sunday to Monday as a second miss', () => {
    // Sunday miss (joker) then Monday miss: different weeks, both forgiven.
    const info = evaluateStreak(days({ '2026-11-06': 'd', '2026-11-08': 'm', '2026-11-09': 'm', '2026-11-10': 'd' }), '2026-11-10')
    expect(info.current).toBe(2)
    expect(info.jokerDays).toEqual(['2026-11-08', '2026-11-09'])
  })
  it('ignores a pending today and never spends a joker on it', () => {
    const info = evaluateStreak(days({ '2026-11-12': 'd', '2026-11-13': 'd', [TODAY]: 'm' }), TODAY)
    expect(info).toMatchObject({ current: 2, jokerDays: [], jokerUsed: false, state: 'active' })
  })
  it('still lets a joker be used yesterday while today is pending', () => {
    const info = evaluateStreak(days({ '2026-11-12': 'd', '2026-11-13': 'm', [TODAY]: 'm' }), TODAY)
    expect(info).toMatchObject({ current: 1, jokerDays: ['2026-11-13'], jokerUsed: true, state: 'joker' })
  })
  it('does not spend a joker while no streak is running', () => {
    // Mon missed with nothing to protect, Tue done, Wed missed: Wed is still forgiven.
    const info = evaluateStreak(days({ '2026-11-09': 'm', '2026-11-10': 'd', '2026-11-11': 'm', '2026-11-12': 'd' }), '2026-11-12')
    expect(info.current).toBe(2)
    expect(info.jokerDays).toEqual(['2026-11-11'])
  })
  it('skips off days without using the joker', () => {
    const info = evaluateStreak(days({ '2026-11-09': 'd', '2026-11-10': '-', '2026-11-11': 'd', '2026-11-12': '-', '2026-11-13': 'd' }), TODAY)
    expect(info).toMatchObject({ current: 3, jokerDays: [] })
  })
  it('ended: no running streak but a best', () => {
    const info = evaluateStreak(
      days({ '2026-11-09': 'd', '2026-11-10': 'd', '2026-11-11': 'd', '2026-11-12': 'm', '2026-11-13': 'm' }),
      TODAY,
    )
    expect(info).toMatchObject({ current: 0, best: 3, state: 'ended' })
  })
  it('none: nothing done yet', () => {
    expect(evaluateStreak(days({ '2026-11-13': 'm' }), TODAY)).toMatchObject({ current: 0, best: 0, state: 'none' })
    expect(evaluateStreak([], TODAY).state).toBe('none')
  })
  it('jokerUsed only refers to the week of today', () => {
    const info = evaluateStreak(days({ '2026-11-03': 'd', '2026-11-04': 'm', '2026-11-05': 'd', '2026-11-10': 'd' }), '2026-11-10')
    expect(info.jokerDays).toEqual(['2026-11-04'])
    expect(info.jokerUsed).toBe(false)
    expect(info.state).toBe('active')
  })
  it('ignores days after today', () => {
    const info = evaluateStreak(days({ '2026-11-13': 'd', '2026-11-15': 'm', '2026-11-16': 'm' }), TODAY)
    expect(info.current).toBe(1)
  })
  it('best is never below current', () => {
    const info = evaluateStreak(days({ '2026-11-12': 'd', '2026-11-13': 'd', [TODAY]: 'd' }), TODAY)
    expect(info).toMatchObject({ current: 3, best: 3 })
  })
})

describe('streakInfo (routine)', () => {
  it('exposes best alongside current with the joker applied', () => {
    // Old run Nov 2,3,(4 missed = joker),5,6; then Nov 7,8 missed breaks; 9..13 -> 12 forgiven.
    const c = [
      comp('2026-11-02'), comp('2026-11-03'), comp('2026-11-05'), comp('2026-11-06'),
      comp('2026-11-09'), comp('2026-11-10'), comp('2026-11-11'), comp('2026-11-13'),
    ]
    const info = streakInfo(routine(), c, TODAY)
    expect(info.best).toBe(4)
    expect(info.current).toBe(4)
    expect(info.jokerUsed).toBe(true)
    expect(info.jokerDays).toEqual(['2026-11-04', '2026-11-12'])
  })
  it('counts min as done', () => {
    const c = [comp('2026-11-12', 'min'), comp('2026-11-13', 'min')]
    expect(streakInfo(routine(), c, TODAY)).toMatchObject({ current: 2, jokerDays: [] })
  })
  it('does not forgive days before the routine existed', () => {
    const r = routine({ createdAt: new Date(2026, 10, 12, 8).toISOString() })
    const info = streakInfo(r, [comp('2026-11-12'), comp('2026-11-13')], TODAY)
    expect(info).toMatchObject({ current: 2, jokerDays: [], state: 'active' })
  })
  it('only scheduled days can be missed', () => {
    // Mon/Wed/Fri: Mon 9 done, Wed 11 missed (joker), Fri 13 done. Tue/Thu are off.
    const r = routine({ days: [0, 2, 4] })
    const info = streakInfo(r, [comp('2026-11-09'), comp('2026-11-13')], TODAY)
    expect(info).toMatchObject({ current: 2, jokerDays: ['2026-11-11'] })
  })
  it('a Sunday-only routine gets a joker per week', () => {
    const r = routine({ days: [6] })
    const c = [comp('2026-10-25'), comp('2026-11-08')] // Nov 1 missed (its week joker)
    const info = streakInfo(r, c, TODAY)
    expect(info).toMatchObject({ current: 2, jokerDays: ['2026-11-01'] })
  })
  it('today done after a joker keeps the streak running', () => {
    const c = [comp('2026-11-12'), comp('2026-11-14')]
    expect(streakInfo(routine(), c, TODAY)).toMatchObject({ current: 2, jokerDays: ['2026-11-13'], state: 'joker' })
  })
})

describe('cellStates', () => {
  it('maps states over a range', () => {
    const c = [comp('2026-11-11'), comp('2026-11-12', 'min'), comp('2026-11-13', 'skipped')]
    expect(cellStates(routine(), c, '2026-11-11', '2026-11-14', TODAY)).toEqual(['full', 'min', 'empty', 'pending'])
  })
  it('shows done today as done', () => {
    expect(cellStates(routine(), [comp(TODAY)], TODAY, TODAY, TODAY)).toEqual(['full'])
  })
  it('marks unscheduled days empty', () => {
    const r = routine({ days: [0] })
    expect(cellStates(r, [], '2026-11-13', '2026-11-14', TODAY)).toEqual(['empty', 'empty'])
  })
  it('marks days before creation and in the future empty', () => {
    const r = routine({ createdAt: new Date(2026, 10, 13, 8).toISOString() })
    expect(cellStates(r, [], '2026-11-12', '2026-11-15', TODAY)).toEqual(['empty', 'empty', 'pending', 'empty'])
  })
})

describe('weekSummary', () => {
  it('counts per day and flags future days', () => {
    const a = routine({ id: 'a' })
    const b = routine({ id: 'b', days: [0, 1] })
    const c = [comp('2026-11-09', 'full', 'a'), comp('2026-11-09', 'min', 'b'), comp('2026-11-10', 'full', 'a')]
    const week = weekSummary([a, b], c, '2026-11-09', TODAY)
    expect(week).toHaveLength(7)
    expect(week[0]).toEqual({ date: '2026-11-09', full: 1, min: 1, total: 2, future: false })
    expect(week[1]).toMatchObject({ full: 1, min: 0, total: 2 })
    expect(week[2]).toMatchObject({ full: 0, total: 1, future: false })
    expect(week[5]).toMatchObject({ date: '2026-11-14', future: false })
    expect(week[6]).toMatchObject({ date: '2026-11-15', total: 1, future: true })
  })
  it('excludes routines not yet created', () => {
    const r = routine({ createdAt: new Date(2026, 10, 12, 8).toISOString() })
    expect(weekSummary([r], [], '2026-11-09', TODAY)[0].total).toBe(0)
  })
})

describe('completionRate', () => {
  it('is 0 for nothing scheduled', () => {
    expect(completionRate([], [], '2026-11-01', TODAY)).toBe(0)
  })
  it('divides done by scheduled days only', () => {
    const r = routine({ days: [0, 1] }) // Mon, Tue: 9th and 10th in range
    const c = [comp('2026-11-09'), comp('2026-11-10', 'skipped')]
    expect(completionRate([r], c, '2026-11-09', '2026-11-14')).toBe(0.5)
  })
  it('ignores days before creation', () => {
    const r = routine({ createdAt: new Date(2026, 10, 13, 8).toISOString() })
    expect(completionRate([r], [comp('2026-11-13')], '2026-11-01', '2026-11-14')).toBe(0.5)
  })
})
