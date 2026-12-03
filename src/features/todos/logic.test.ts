import { describe, expect, it } from 'vitest'
import { setAppTimeZone } from '../../domain/date'
import type { Todo } from '../../domain/types'
import { carriedOver, parseQuickAdd, plannedFor, tomorrowKey, visibleTodos } from './logic'

let n = 0
function todo(over: Partial<Todo> = {}): Todo {
  n += 1
  return {
    id: `t${n}`, kind: 'todo', text: `iş ${n}`, createdAt: `2026-03-0${Math.min(n, 9)}T10:00:00.000Z`,
    done: false, doneAt: null, date: '2026-03-10', order: n, ...over,
  }
}

describe('visibleTodos', () => {
  const today = '2026-03-10'
  it('orders open items by planned day, then order', () => {
    const a = todo({ date: '2026-03-10', order: 1 })
    const b = todo({ date: '2026-03-08', order: 5 })
    const c = todo({ date: '2026-03-10', order: 0 })
    expect(visibleTodos([a, b, c], today).open.map((t) => t.id)).toEqual([b.id, c.id, a.id])
  })
  it('hides open items planned for a later day', () => {
    const later = todo({ date: '2026-03-11' })
    const now = todo()
    expect(visibleTodos([later, now], today).open).toEqual([now])
  })
  it('keeps only items ticked today, newest first', () => {
    const early = todo({ done: true, doneAt: '2026-03-10T07:00:00.000Z' })
    const late = todo({ done: true, doneAt: '2026-03-10T12:00:00.000Z' })
    const old = todo({ done: true, doneAt: '2026-03-09T12:00:00.000Z' })
    const v = visibleTodos([early, old, late], today)
    expect(v.doneToday.map((t) => t.id)).toEqual([late.id, early.id])
    expect(v.open).toEqual([])
  })
  it('reads the tick day in the app time zone, not UTC', () => {
    setAppTimeZone('Europe/Warsaw')
    try {
      // 23:30 UTC on the 9th is 00:30 on the 10th in Warsaw (UTC+1 in March).
      const t = todo({ done: true, doneAt: '2026-03-09T23:30:00.000Z' })
      expect(visibleTodos([t], '2026-03-10').doneToday).toHaveLength(1)
      expect(visibleTodos([t], '2026-03-09').doneToday).toHaveLength(0)
    } finally {
      setAppTimeZone(null)
    }
  })
})

describe('plannedFor', () => {
  it('lists open items for exactly that day', () => {
    const tm = todo({ date: '2026-03-11' })
    const tmDone = todo({ date: '2026-03-11', done: true, doneAt: '2026-03-10T10:00:00.000Z' })
    const other = todo({ date: '2026-03-12' })
    expect(plannedFor([tm, tmDone, other], tomorrowKey('2026-03-10'))).toEqual([tm])
  })
})

describe('carriedOver', () => {
  it('labels older open items', () => {
    expect(carriedOver(todo({ date: '2026-03-09' }), '2026-03-10')).toBe('Dünden')
    expect(carriedOver(todo({ date: '2026-03-07' }), '2026-03-10')).toBe('3 gün önce')
  })
  it('is null for today, future and done items', () => {
    expect(carriedOver(todo({ date: '2026-03-10' }), '2026-03-10')).toBeNull()
    expect(carriedOver(todo({ date: '2026-03-11' }), '2026-03-10')).toBeNull()
    expect(carriedOver(todo({ date: '2026-03-01', done: true, doneAt: 'x' }), '2026-03-10')).toBeNull()
  })
  it('counts across a month and a clock change', () => {
    expect(carriedOver(todo({ date: '2026-03-28' }), '2026-04-02')).toBe('5 gün önce')
  })
})

describe('parseQuickAdd', () => {
  it('trims and collapses spaces', () => {
    expect(parseQuickAdd('  su   iç \t ')).toEqual(['su iç'])
  })
  it('ignores empty input', () => {
    expect(parseQuickAdd('   \n \r\n')).toEqual([])
    expect(parseQuickAdd('')).toEqual([])
  })
  it('splits pasted lines into items', () => {
    expect(parseQuickAdd('a\n\n  b  \r\nc')).toEqual(['a', 'b', 'c'])
  })
  it('drops list bullets from pasted lists', () => {
    expect(parseQuickAdd('- süt al\n* ekmek\n1. fatura\n[ ] spor')).toEqual(['süt al', 'ekmek', 'fatura', 'spor'])
  })
  it('keeps a dash that is part of a word', () => {
    expect(parseQuickAdd('-5 derece')).toEqual(['-5 derece'])
  })
  it('cuts at 200 characters', () => {
    const [one] = parseQuickAdd('x'.repeat(250))
    expect(one).toHaveLength(200)
  })
})
