import { addDays, fromDateKey, weekdayIndex } from '../../../domain/date'
import { ROUTINE_COLORS, minTone, type RoutineColor } from '../../../design/palette'
import type { CellState } from '../../../domain/streak'
import { JOKER_BADGE } from '../streakCopy'

const HEADERS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']
const STATE_LABEL: Record<CellState, string> = {
  full: 'tam',
  min: 'minimum',
  pending: 'bekliyor',
  empty: '',
}

interface MonthCalendarProps {
  /** First day of the month (YYYY-MM-01). */
  monthStart: string
  /** One state per day of the month, starting at `monthStart`. */
  cells: CellState[]
  color: RoutineColor
  today: string
  /** Missed days the weekly joker forgave: drawn with a subtle dashed outline. */
  jokerDays?: string[]
}

export function MonthCalendar({ monthStart, cells, color, today, jokerDays = [] }: MonthCalendarProps) {
  const jokers = new Set(jokerDays)
  const anyJoker = cells.some((_, i) => jokers.has(addDays(monthStart, i)))
  const base = ROUTINE_COLORS[color]
  const title = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' }).format(fromDateKey(monthStart))
  const lead = weekdayIndex(monthStart)
  return (
    <section aria-label={title}>
      <h3 className="mb-2 text-headline font-semibold capitalize">{title}</h3>
      <div className="grid grid-cols-7 gap-1 text-center text-caption text-muted" aria-hidden="true">
        {HEADERS.map((h) => (
          <span key={h}>{h}</span>
        ))}
      </div>
      <ul className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: lead }, (_, i) => (
          <li key={`blank-${i}`} aria-hidden="true" />
        ))}
        {cells.map((state, i) => {
          const date = addDays(monthStart, i)
          const isToday = date === today
          const joker = jokers.has(date)
          const fill =
            state === 'full'
              ? { backgroundColor: base }
              : state === 'min'
                ? { backgroundColor: minTone(color) }
                : undefined
          // Today gets a text-colour ring (over any fill); a pending today keeps its routine ring inside it.
          const shadow = isToday
            ? state === 'pending'
              ? `inset 0 0 0 2px var(--color-text), inset 0 0 0 4px ${base}`
              : 'inset 0 0 0 2px var(--color-text)'
            : state === 'pending'
              ? `inset 0 0 0 1.5px ${base}`
              : undefined
          const style = shadow ? { ...fill, boxShadow: shadow } : fill
          return (
            <li
              key={date}
              style={style}
              className={`flex aspect-square items-center justify-center rounded-cell text-footnote ${
                state === 'empty' ? 'bg-empty text-muted' : state === 'full' ? 'text-on-accent' : 'text-text'
              } ${isToday ? 'font-bold' : ''} ${joker ? 'outline-1 -outline-offset-1 outline-dashed outline-muted' : ''}`}
            >
              {i + 1}
              {isToday && <span className="sr-only">, bugün</span>}
              {STATE_LABEL[state] && <span className="sr-only">, {STATE_LABEL[state]}</span>}
              {joker && <span className="sr-only">, {JOKER_BADGE}</span>}
            </li>
          )
        })}
      </ul>
      {anyJoker && (
        <p className="m-0 mt-2 flex items-center gap-2 text-caption text-muted">
          <span aria-hidden="true" className="size-3 rounded-cell bg-empty outline-1 -outline-offset-1 outline-dashed outline-muted" />
          Kesikli çerçeve: {JOKER_BADGE}
        </p>
      )}
    </section>
  )
}
