import { useEffect, useRef } from 'react'
import { ROUTINE_COLORS, type RoutineColor } from '../design/palette'

export interface CheckCircleProps {
  state: 'full' | 'min' | 'pending'
  color: RoutineColor
  /** Accessible name, e.g. "Sabit kalkış: tamamlandı". */
  label: string
  onPress: () => void
}

/** When the user last tapped a tick. Only a fresh tap plays the draw animation, so re-mounting a done tick stays still. */
let lastPress = -Infinity
const FRESH_MS = 800

/** Call from a tick's click handler: small haptic tap (where supported) and arms the draw animation. */
export function markTickPress(completing: boolean): void {
  lastPress = performance.now()
  if (completing) {
    try {
      navigator.vibrate?.(10)
    } catch {
      /* haptics are optional */
    }
  }
}

function reducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Check mark that draws itself and bounces its round badge (under 300 ms). Plays only right after a tap
 * and never under prefers-reduced-motion. Put it inside the badge element: that parent is the one that bounces.
 */
export function DrawCheck({ size, strokeWidth, color = 'currentColor' }: { size: number; strokeWidth: number; color?: string }) {
  const path = useRef<SVGPathElement>(null)
  useEffect(() => {
    const el = path.current
    if (!el || performance.now() - lastPress > FRESH_MS || reducedMotion() || typeof el.animate !== 'function') return
    el.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 220, easing: 'ease-out', fill: 'both' })
    el.parentElement?.parentElement?.animate(
      [{ transform: 'scale(0.6)' }, { transform: 'scale(1.14)', offset: 0.6 }, { transform: 'scale(1)' }],
      { duration: 260, easing: 'ease-out' },
    )
  }, [])
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path ref={path} d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} strokeDasharray={1} />
    </svg>
  )
}

/** 44 px check button with the full / min / pending visuals. */
export function CheckCircle({ state, color, label, onPress }: CheckCircleProps) {
  const c = ROUTINE_COLORS[color]
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => {
        markTickPress(state === 'pending')
        onPress()
      }}
      className="flex size-[var(--tap)] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {state === 'full' ? (
        <span className="flex size-[30px] items-center justify-center rounded-full text-bg" style={{ background: c }}>
          <DrawCheck size={18} strokeWidth={2.8} />
        </span>
      ) : (
        <span
          className="size-[26px] rounded-full border-2 border-solid"
          style={{
            borderColor: c,
            background: state === 'min' ? `linear-gradient(90deg, ${c} 50%, transparent 50%)` : 'transparent',
          }}
        />
      )}
    </button>
  )
}
