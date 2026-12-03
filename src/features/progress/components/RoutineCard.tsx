import { memo } from 'react'
import { routineInk, type RoutineColor } from '../../../design/palette'
import { RoutineIcon, type RoutineIconName } from '../../../design/routineIcons'
import type { CellState, StreakInfo } from '../../../domain/streak'
import { JOKER_BADGE, streakCardText } from '../streakCopy'
import { HeatGrid } from './HeatGrid'

interface RoutineCardProps {
  name: string
  color: RoutineColor
  icon?: RoutineIconName
  streak: number
  /** Streak with best and joker state; when given it drives the "Seri N gün · En iyi M" line. */
  info?: StreakInfo
  /** "Hedef 66 gün · 12 kaldı", or null when every milestone is reached. */
  nextText?: string | null
  cells: CellState[]
  onOpen: () => void
}

export const RoutineCard = memo(function RoutineCard({ name, color, icon, streak, info, nextText = null, cells, onOpen }: RoutineCardProps) {
  const streakText = info ? streakCardText(info) : `${streak} gün seri`
  const joker = info?.jokerUsed ?? false
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${name}, ${streakText}${joker ? `, ${JOKER_BADGE}` : ''}${nextText ? `, sonraki hedef ${nextText}` : ''}. Ayrıntıları aç`}
      className="flex min-h-11 w-full flex-col gap-2 rounded-card bg-surface p-4 text-left focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span className="block">
        <span className="flex items-center gap-2 text-footnote font-semibold text-text">
          <span aria-hidden="true" className="shrink-0" style={{ color: routineInk(color) }}>
            <RoutineIcon name={icon} size={16} />
          </span>
          <span className="min-w-0 truncate">{name}</span>
        </span>
        <span className="block text-footnote font-semibold" style={{ color: routineInk(color) }}>
          {streakText}
        </span>
        {joker && <span className="block text-caption text-muted">{JOKER_BADGE}</span>}
        {nextText && <span className="block text-caption text-muted">{nextText}</span>}
      </span>
      <span className="block" aria-hidden="true">
        <HeatGrid cells={cells} color={color} label="" />
      </span>
    </button>
  )
})
