import { useEffect, useRef } from 'react'
import { ROUTINE_COLORS, minTone, routineInk, tint } from '../../../design/palette'
import { RoutineIcon } from '../../../design/routineIcons'
import { clockToMinutes, minutesToClock } from '../../../domain/date'
import type { CompletionStatus, Routine } from '../../../domain/types'
import { BlockCheck } from '../timeline/BlockCheck'
import { MIN_BLOCK_PX, layoutDay } from '../timeline/layout'
import { useNowMinutes } from '../useNowMinutes'

export interface TimelineEntry {
  routine: Routine
  /** Null: no time, goes to the "Gün içinde" strip. */
  time: string | null
  status: CompletionStatus | undefined
  /** Nominal length in minutes; the block height follows it. Defaults to 30. */
  durationMin?: number
}

interface Props {
  entries: TimelineEntry[]
  nextId: string | null
  onCheck: (entry: TimelineEntry) => void
  onOpen: (routine: Routine) => void
}

const isDone = (s: CompletionStatus | undefined) => s === 'full' || s === 'min'

function statusWord(s: CompletionStatus | undefined): string {
  switch (s) {
    case 'full':
      return 'tamamlandı'
    case 'min':
      return 'minimum yapıldı'
    case 'skipped':
      return 'atlandı'
    default:
      return 'bekliyor'
  }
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

interface BlockProps {
  entry: TimelineEntry
  isNext: boolean
  /** Side-by-side columns; a narrow block drops its icon tile. */
  lanes?: number
  onCheck: () => void
  onOpen: () => void
}

/** One routine as a rounded block: colour bar, icon tile, text, check. */
function Block({ entry, isNext, lanes = 1, onCheck, onOpen }: BlockProps) {
  const { routine, status, time } = entry
  const color = ROUTINE_COLORS[routine.color]
  const ink = routineInk(routine.color)
  const done = isDone(status)
  const muted = done || status === 'skipped'
  const state = status === 'full' ? 'full' : status === 'min' ? 'min' : 'pending'
  const label = [routine.name, time, statusWord(status), isNext ? 'sıradaki' : null].filter(Boolean).join(', ')
  const sub = subtitle(routine, status)
  return (
    <div
      className={`relative h-full overflow-hidden rounded-row ${muted ? 'bg-surface' : ''}`}
      style={{
        background: muted ? undefined : tint(routine.color),
        boxShadow: isNext && !done ? `inset 0 0 0 1px ${color}` : undefined,
      }}
    >
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: muted ? minTone(routine.color) : color }} aria-hidden="true" />
      <button
        type="button"
        onClick={onOpen}
        aria-label={label}
        className={`absolute inset-0 flex min-w-0 items-center gap-3 pl-3 text-left ${lanes > 1 ? 'pr-11' : 'pr-12'}`}
      >
        {lanes === 1 && (
          <span
            className="flex size-9 shrink-0 items-center justify-center rounded-control"
            style={{ background: muted ? minTone(routine.color) : color, color: muted ? ink : 'var(--color-on-accent)' }}
            aria-hidden="true"
          >
            <RoutineIcon name={routine.icon} size={20} />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col" aria-hidden="true">
          <span className={`font-semibold ${lanes > 1 ? 'line-clamp-2 text-footnote' : 'truncate text-body'} ${muted ? 'text-muted' : 'text-text'}`}>{routine.name}</span>
          <span className="truncate text-footnote tabular-nums text-muted">{time ? (lanes > 1 ? time : `${time} · ${sub}`) : sub}</span>
        </span>
      </button>
      <div className="absolute inset-y-0 right-0 flex items-center">
        <BlockCheck
          state={state}
          color={routine.color}
          label={done ? `${routine.name}: işareti kaldır` : `${routine.name}: tamamla`}
          onPress={onCheck}
        />
      </div>
    </div>
  )
}

/** "Gün Çizgisi": the day as a vertical line with routines as blocks, plus an untimed "Gün içinde" strip. */
export function Timeline({ entries, nextId, onCheck, onOpen }: Props) {
  const nowMin = useNowMinutes()
  const timed = entries.filter((e) => e.time !== null)
  const untimed = entries.filter((e) => e.time === null)
  const entryById = new Map(timed.map((e) => [e.routine.id, e]))
  const layout = layoutDay(
    timed.map((e) => ({ id: e.routine.id, minutes: clockToMinutes(e.time!), durationMin: e.durationMin })),
    nowMin,
  )
  const { now } = layout

  // Bring "now" into view once, on first open. 'instant' ignores any CSS smooth scrolling.
  const nowRef = useRef<HTMLDivElement>(null)
  const scrolled = useRef(false)
  useEffect(() => {
    const el = nowRef.current
    if (scrolled.current || !el) return
    scrolled.current = true
    const r = el.getBoundingClientRect()
    if (r.top < 96 || r.bottom > window.innerHeight - 120) {
      el.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
  })

  const nowLabel = minutesToClock(nowMin)

  return (
    <div className="flex flex-col gap-3">
      {untimed.length > 0 && (
        <section aria-label="Gün içinde" className="flex flex-col gap-2">
          <h2 className="text-footnote font-semibold text-muted">Gün içinde</h2>
          <ul className="flex flex-col gap-1">
            {untimed.map((e) => (
              <li key={e.routine.id} style={{ height: MIN_BLOCK_PX }}>
                <Block entry={e} isNext={nextId === e.routine.id} onCheck={() => onCheck(e)} onOpen={() => onOpen(e.routine)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {timed.length > 0 && (
        <div className="relative" style={{ height: layout.height }}>
          {/* The line itself, one piece per stretch of the day, with an hour tick and label per hour. */}
          {layout.segments.map((s) => (
            <span key={s.from} className="absolute left-14 w-0.5 -translate-x-1/2 bg-line" style={{ top: s.y, height: s.height }} aria-hidden="true" />
          ))}
          {layout.hours.map((h) => {
            const nearNow = now !== null && Math.abs(now.y - h.y) < 20
            return (
              <div key={`${h.hour}-${h.y}`} aria-hidden="true">
                <span className="absolute left-14 h-px w-2 -translate-x-1/2 bg-line" style={{ top: h.y }} />
                {!nearNow && (
                  <span className="absolute left-0 w-11 -translate-y-1/2 text-right text-caption tabular-nums text-muted" style={{ top: h.y }}>
                    {String(h.hour % 24).padStart(2, '0')}:00
                  </span>
                )}
              </div>
            )
          })}
          {/* A folded gap of more than two hours. */}
          {layout.breaks.map((b) => (
            <div key={b.y} className="absolute inset-x-0 flex items-center" style={{ top: b.y, height: b.height }} aria-hidden="true">
              <span className="relative left-14 flex size-8 -translate-x-1/2 items-center justify-center rounded-full bg-raised text-footnote font-semibold leading-none text-muted">…</span>
              <span className="ml-0 h-px flex-1 border-t border-dashed border-line" />
            </div>
          ))}

          <ul className="absolute inset-y-0 left-[4.5rem] right-0" aria-label="Gün çizgisi">
            {layout.blocks.map((b) => {
              const e = entryById.get(b.id)!
              return (
                <li
                  key={b.id}
                  className="absolute px-px pb-1"
                  style={{ top: b.top, height: b.height, left: `${(b.lane / b.lanes) * 100}%`, width: `${100 / b.lanes}%` }}
                >
                  <Block entry={e} isNext={nextId === b.id} lanes={b.lanes} onCheck={() => onCheck(e)} onOpen={() => onOpen(e.routine)} />
                </li>
              )
            })}
          </ul>

          {/* Node on the line for each block. */}
          {layout.blocks
            .filter((b) => b.lane === 0)
            .map((b) => {
              const e = entryById.get(b.id)!
              const done = isDone(e.status)
              const color = ROUTINE_COLORS[e.routine.color]
              return (
                <span
                  key={b.id}
                  className="absolute left-14 size-3 -translate-x-1/2 rounded-full border-2"
                  style={{ top: b.top + 24, borderColor: color, background: done ? color : 'var(--color-bg)' }}
                  aria-hidden="true"
                />
              )
            })}

          {now && (
            <div
              ref={nowRef}
              data-testid="now-marker"
              className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
              style={{ top: now.y }}
            >
              <span className="flex w-12 flex-col items-center rounded-control bg-accent px-1 py-px text-center text-caption font-semibold leading-tight text-on-accent">
                <span>Şimdi</span>
                <span className="tabular-nums">{nowLabel}</span>
              </span>
              <span className="ml-0.5 size-3 shrink-0 rounded-full bg-accent-graphic" />
              <span className="-ml-1.5 h-0.5 flex-1 bg-accent-graphic" />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
