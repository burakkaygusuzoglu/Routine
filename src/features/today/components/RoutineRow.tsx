import { ROUTINE_COLORS, routineInk, tint } from '../../../design/palette'
import { RoutineIcon } from '../../../design/routineIcons'
import type { CompletionStatus, Routine } from '../../../domain/types'
import { CheckCircle } from './CheckCircle'
import { DayDots, type CellState } from './DayDots'
import { MISSED_LINE } from '../missed'

interface Props {
  routine: Routine
  time: string | null
  status: CompletionStatus | undefined
  cells: CellState[]
  streak: number
  isNext: boolean
  /** Scheduled yesterday, not done, still pending today. */
  missed?: boolean
  /** Kind line to show when `missed` (joker / ended / plain). */
  missedText?: string
  onCheck: () => void
  onOpen: () => void
}

function subtitle(routine: Routine, status: CompletionStatus | undefined): string {
  switch (status) {
    case 'full':
      return 'Tam yapıldı'
    case 'min':
      return 'Minimum yapıldı'
    case 'skipped':
      return 'Bugün atlandı'
    default:
      return routine.minText.trim() ? `Min: ${routine.minText}` : 'Bekliyor'
  }
}

export function RoutineRow({ routine, time, status, cells, streak, isNext, missed = false, missedText = MISSED_LINE, onCheck, onOpen }: Props) {
  const color = ROUTINE_COLORS[routine.color]
  /** Same hue, darker in the light theme: for text and icons. */
  const ink = routineInk(routine.color)
  const done = status === 'full' || status === 'min'
  const showMissed = missed && status === undefined
  const state = status === 'full' ? 'full' : status === 'min' ? 'min' : 'pending'
  return (
    <li
      className="flex items-center rounded-row bg-surface pl-1 pr-3"
      style={isNext ? { background: tint(routine.color), boxShadow: `inset 0 0 0 1px ${color}` } : undefined}
    >
      <CheckCircle
        state={state}
        color={routine.color}
        label={done ? `${routine.name}: işareti kaldır` : `${routine.name}: tamamla`}
        onPress={onCheck}
      />
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${routine.name}: seçenekleri aç`}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2 py-2 pl-2 text-left"
      >
        <span className="shrink-0" style={{ color: ink }}>
          <RoutineIcon name={routine.icon} size={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-semibold">{routine.name}</span>
          {showMissed ? (
            <span className="block text-footnote" style={{ color: ink }}>
              {time ?? 'Gün sonu'} · {missedText}
            </span>
          ) : (
            <span className="block truncate text-footnote text-muted">
              {time ?? 'Gün sonu'} · {subtitle(routine, status)}
            </span>
          )}
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <DayDots cells={cells} color={routine.color} />
          {streak > 0 && (
            <span className="text-caption font-bold tabular-nums" style={{ color: ink }}>
              {streak} gün
            </span>
          )}
        </span>
      </button>
    </li>
  )
}
