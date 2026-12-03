import { ROUTINE_COLORS, type RoutineColor } from '../../../design/palette'
import { DrawCheck, markTickPress } from '../../../ui/CheckCircle'

interface Props {
  state: 'full' | 'min' | 'pending'
  color: RoutineColor
  label: string
  onPress: () => void
}

/** 44 px check button. Local copy of the shared component with the same props (and aria-pressed). */
export function CheckCircle({ state, color, label, onPress }: Props) {
  const c = ROUTINE_COLORS[color]
  return (
    <button
      type="button"
      onClick={() => {
        markTickPress(state === 'pending')
        onPress()
      }}
      aria-label={label}
      aria-pressed={state !== 'pending'}
      className="flex size-11 shrink-0 items-center justify-center"
    >
      {state === 'full' ? (
        <span className="flex size-[30px] items-center justify-center rounded-full" style={{ background: c }}>
          <DrawCheck size={16} strokeWidth={3} color="var(--color-on-accent)" />
        </span>
      ) : (
        <span
          className="size-[26px] rounded-full border-2"
          style={{
            borderColor: c,
            background: state === 'min' ? `linear-gradient(90deg, ${c} 50%, transparent 50%)` : 'transparent',
          }}
        />
      )}
    </button>
  )
}
