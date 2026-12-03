import { routineInk } from '../../../design/palette'
import { RoutineIcon } from '../../../design/routineIcons'
import type { Routine } from '../../../domain/types'
import { Button } from '../../../ui'

interface Props {
  done: number
  total: number
  next: Routine | null
  nextTime: string | null
  onStart: () => void
}

/** Day ring: the arc eases to its new length when a routine is ticked (no motion under prefers-reduced-motion). */
function DayRing({ done, total }: { done: number; total: number }) {
  const size = 76
  const thickness = 8
  const r = (size - thickness) / 2
  const circ = 2 * Math.PI * r
  const v = total ? Math.min(1, done / total) : 0
  return (
    <div role="img" aria-label={`${done}/${total} tamamlandı`} className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={thickness} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-accent-graphic)"
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - v)}
          className="transition-[stroke-dashoffset,opacity] duration-300 ease-out motion-reduce:transition-none"
          style={{ opacity: v > 0 ? 1 : 0 }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-title font-extrabold tabular-nums" aria-hidden="true">
        {done}/{total}
      </div>
    </div>
  )
}

/** Progress ring plus the next routine (or "Bugün tamam"). */
export function Hero({ done, total, next, nextTime, onStart }: Props) {
  const allDone = total > 0 && next === null
  return (
    <section aria-label="Sıradaki" className="flex items-center gap-4 rounded-hero bg-surface p-4">
      <DayRing done={done} total={total} />
      <div className="min-w-0 flex-1">
        {next ? (
          <>
            <p className="text-footnote font-semibold text-muted">Sıradaki{nextTime ? ` · ${nextTime}` : ''}</p>
            <p className="flex items-start gap-2 text-title font-extrabold">
              <span className="mt-1 hidden shrink-0 min-[420px]:block" style={{ color: routineInk(next.color) }}>
                <RoutineIcon name={next.icon} size={24} />
              </span>
              <span className="line-clamp-2 min-w-0 [overflow-wrap:normal] [word-break:normal]">{next.name}</span>
            </p>
            {next.minText.trim() && <p className="text-footnote text-muted">Min: {next.minText}</p>}
            <Button look="strong" className="mt-2 w-full min-[420px]:hidden" onClick={onStart}>
              Başla
            </Button>
          </>
        ) : allDone ? (
          <>
            <p className="text-title font-extrabold">Bugün tamam</p>
            <p className="text-footnote text-muted">Hepsi işaretli. İyi dinlen.</p>
          </>
        ) : (
          <>
            <p className="text-title font-extrabold">Bugün rutin yok</p>
            <p className="text-footnote text-muted">Bugün için planlı bir şey görünmüyor.</p>
          </>
        )}
      </div>
      {next && (
        <Button look="strong" className="hidden shrink-0 min-[420px]:block" onClick={onStart}>
          Başla
        </Button>
      )}
    </section>
  )
}
