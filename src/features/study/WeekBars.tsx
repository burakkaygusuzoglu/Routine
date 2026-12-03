import { useLiveQuery } from 'dexie-react-hooks'
import { store } from '../../data/store'
import { addDays, dateRange, weekdayIndex } from '../../domain/date'
import type { DateKey, StudyDay } from '../../domain/types'
import { Card } from '../../ui'
import { elapsedMs, formatShort } from './logic'

const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']

/** Bar fill for a day: reached the target = full accent, some time = lighter tint, none = nothing. */
export function barTone(ms: number, targetMs: number): string {
  if (ms <= 0) return 'bg-empty'
  return ms >= targetMs ? 'bg-accent-graphic' : 'bg-accent-graphic/45'
}

/** Accessible text of one day: time, target and whether the target was reached. */
export function barLabel(day: string, ms: number, targetMs: number): string {
  const state = ms <= 0 ? 'çalışılmadı' : ms >= targetMs ? 'hedefe ulaşıldı' : 'hedefin altında'
  return `${day}: ${formatShort(ms)}, hedef ${formatShort(targetMs)}, ${state}`
}

/** Legend under a study chart: the labelled target line and the three bar tones. */
export function StudyBarKey({ targetMs }: { targetMs: number }) {
  return (
    <ul className="m-0 flex list-none flex-wrap items-center gap-x-4 gap-y-1 p-0 text-caption text-muted">
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="w-4 border-t-2 border-dashed border-text/70" />
        hedef {formatShort(targetMs)}
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="size-3 rounded-cell bg-accent-graphic" />
        hedefe ulaştı
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="size-3 rounded-cell bg-accent-graphic/45" />
        kısmen
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="size-3 rounded-cell bg-empty ring-1 ring-inset ring-line" />
        çalışılmadı
      </li>
    </ul>
  )
}

export interface DayBar {
  date: DateKey
  ms: number
  /** After today: nothing to show yet. */
  future?: boolean
}

/** Seven-day bars (presentational): used by Çalışma and Haftalık. */
export function StudyBars({ days, targetMs, today, label }: { days: DayBar[]; targetMs: number; today: DateKey; label: string }) {
  // A little headroom so the target line never sits on the top edge.
  const scale = Math.max(targetMs, ...days.map((d) => d.ms)) * 1.15
  const pct = (ms: number) => `${Math.min(100, (ms / scale) * 100)}%`
  return (
    <ul aria-label={label} className="m-0 grid list-none grid-cols-7 gap-2 p-0">
      {days.map((d) => (
        <li
          key={d.date}
          aria-label={d.future ? `${WEEKDAYS[weekdayIndex(d.date)]}: henüz gelmedi` : barLabel(WEEKDAYS[weekdayIndex(d.date)], d.ms, targetMs)}
          className="flex min-w-0 flex-col items-center gap-1"
        >
          <span aria-hidden="true" className="flex min-h-8 items-end text-balance text-center text-caption leading-tight text-muted tabular-nums">
            {d.ms > 0 && !d.future ? formatShort(d.ms) : '·'}
          </span>
          <div aria-hidden="true" className={`relative flex h-24 w-full items-end overflow-hidden rounded-cell bg-raised ${d.future ? 'opacity-50' : ''}`}>
            {!d.future && <div className={`w-full ${barTone(d.ms, targetMs)}`} style={{ height: d.ms > 0 ? pct(d.ms) : '100%' }} />}
            <div className="absolute inset-x-0 border-t border-dashed border-text/70" style={{ bottom: pct(targetMs) }} />
          </div>
          <span aria-hidden="true" className={`text-caption ${d.date === today ? 'font-bold text-text' : 'text-muted'}`}>
            {WEEKDAYS[weekdayIndex(d.date)]}
          </span>
        </li>
      ))}
    </ul>
  )
}

export interface WeekBarsProps {
  today: DateKey
  /** Day of the live session (yesterday while a session runs past midnight). */
  liveDate: DateKey
  /** Live state of that day, so the bar moves while the timer runs. */
  study: StudyDay
  now: number
}

/** Studied time of the last 7 days with the target as a line. */
export function WeekBars({ today, liveDate, study, now }: WeekBarsProps) {
  const from = addDays(today, -6)
  const logs = useLiveQuery(() => store.listDayLogs(from, today), [today])
  const byDay = new Map((logs ?? []).map((l) => [l.date, l.study]))
  const days = dateRange(from, today).map((date) => {
    const s = date === liveDate ? study : byDay.get(date)
    return { date, ms: s ? elapsedMs(s, now) : 0 }
  })

  const targetMs = study.targetMin * 60_000

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="m-0 text-headline font-semibold">Son 7 gün</h2>
      <StudyBars days={days} targetMs={targetMs} today={today} label="Son 7 günde çalışılan süre" />
      <StudyBarKey targetMs={targetMs} />
    </Card>
  )
}
