import { addDays, fromDateKey, toDateKey } from '../../domain/date'
import type { DateKey, Todo } from '../../domain/types'

export const MAX_TODO_LENGTH = 200

export interface VisibleTodos {
  /** Open items planned for today or earlier: oldest planned day first, then manual order. */
  open: Todo[]
  /** Items ticked today (app time zone), newest first. Older done items stay hidden. */
  doneToday: Todo[]
}

function byPlan(a: Todo, b: Todo): number {
  return a.date.localeCompare(b.date) || a.order - b.order || a.createdAt.localeCompare(b.createdAt)
}

/**
 * What Today shows. Open items planned for a later day are not here: they appear
 * when that day comes (see `plannedFor` for the Night list).
 */
export function visibleTodos(todos: readonly Todo[], today: DateKey): VisibleTodos {
  const open = todos.filter((t) => !t.done && t.date <= today).sort(byPlan)
  const doneToday = todos
    .filter((t) => t.done && t.doneAt !== null && toDateKey(new Date(t.doneAt)) === today)
    .sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? ''))
  return { open, doneToday }
}

/** Open items planned for exactly `date` (the Night "Yarın için" list). */
export function plannedFor(todos: readonly Todo[], date: DateKey): Todo[] {
  return todos.filter((t) => !t.done && t.date === date).sort(byPlan)
}

/** Whole days between two calendar days (b - a). */
function daysBetween(a: DateKey, b: DateKey): number {
  return Math.round((fromDateKey(b).getTime() - fromDateKey(a).getTime()) / 86_400_000)
}

/** "Dünden" / "3 gün önce" for an open item planned before today, otherwise null. */
export function carriedOver(todo: Todo, today: DateKey): string | null {
  if (todo.done || todo.date >= today) return null
  const days = daysBetween(todo.date, today)
  return days === 1 ? 'Dünden' : `${days} gün önce`
}

/** Tomorrow's key, for the Night list. */
export function tomorrowKey(today: DateKey): DateKey {
  return addDays(today, 1)
}

/** One cleaned item: spaces collapsed, leading list bullet dropped, at most 200 characters. */
export function cleanTodoText(line: string): string {
  const text = line
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:[-*•–]|\[[ xX]?\]|\d{1,2}[.)])\s+/, '')
    .trim()
  return text.slice(0, MAX_TODO_LENGTH).trim()
}

/** Typed or pasted text to items: one per non-empty line. */
export function parseQuickAdd(text: string): string[] {
  return text
    .split(/\r\n|\r|\n/)
    .map(cleanTodoText)
    .filter((t) => t !== '')
}

export type PlanDay = 'today' | 'tomorrow'

export interface PlannedItem {
  text: string
  day: PlanDay
}

/**
 * "yarın market", "Yarın: ACP" or "yarın, su iç" gives the text without the prefix; anything
 * else (including "yarınki iş" and a bare "yarın") gives null. Turkish casing: "YARIN" counts.
 */
export function stripTomorrowPrefix(item: string): string | null {
  const m = /^(\S{5})(?:\s*[:,]\s*|\s+)(\S.*)$/u.exec(item)
  if (!m) return null
  const word = m[1].toLocaleLowerCase('tr')
  if (word !== 'yarın' && word !== 'yarin') return null
  return cleanTodoText(m[2]) || null
}

/** Typed or pasted text to items, each with its day: a "yarın" prefix on a line wins over `fallback`. */
export function parsePlannedAdd(text: string, fallback: PlanDay): PlannedItem[] {
  return parseQuickAdd(text).map((item) => {
    const rest = stripTomorrowPrefix(item)
    return rest === null ? { text: item, day: fallback } : { text: rest, day: 'tomorrow' }
  })
}
