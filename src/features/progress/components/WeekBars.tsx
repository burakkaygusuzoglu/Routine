import { Card } from '../../../ui'
import type { DaySummary } from '../../../domain/streak'

const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']
const WEEKDAYS_LONG = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']

interface WeekBarsProps {
  days: DaySummary[]
  today: string
  /** 0..1 average completion so far this week. */
  average: number
}

export function WeekBars({ days, today, average }: WeekBarsProps) {
  return (
    <Card>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-headline font-bold">Bu hafta gün gün</h2>
        <span className="text-footnote text-muted">ortalama %{Math.round(average * 100)}</span>
      </div>
      <ul className="grid grid-cols-7 gap-2">
        {days.map((d, i) => {
          const hasBar = !d.future && d.total > 0
          const done = d.full + d.min
          const met = hasBar && done >= d.total
          const tone = met ? 'bg-accent-graphic' : done > 0 ? 'bg-accent-graphic/45' : 'bg-empty'
          const state = met ? 'hedefe ulaşıldı' : done > 0 ? 'hedefin altında' : 'yapılmadı'
          const label = hasBar
            ? `${WEEKDAYS_LONG[i]}: ${d.total} rutinden ${done} tanesi yapıldı, hedef ${d.total}, ${state}`
            : `${WEEKDAYS_LONG[i]}: veri yok`
          return (
            <li key={d.date} className="flex flex-col items-center gap-1" role="img" aria-label={label}>
              <span className="text-footnote font-semibold" aria-hidden="true">
                {hasBar ? `${done}/${d.total}` : '–'}
              </span>
              <div className="relative flex h-22 w-full flex-col justify-end overflow-hidden rounded-control bg-raised" aria-hidden="true">
                {hasBar && <div className={tone} style={{ height: done > 0 ? `${(done / d.total) * 100}%` : '100%' }} />}
                {hasBar && <div className="absolute inset-x-0 top-1 border-t border-dashed border-text/70" />}
              </div>
              <span
                className={`text-footnote ${d.date === today ? 'font-bold text-text' : 'text-muted'}`}
                aria-hidden="true"
              >
                {WEEKDAYS[i]}
              </span>
            </li>
          )
        })}
      </ul>
      <ul className="m-0 mt-3 flex list-none flex-wrap items-center gap-x-4 gap-y-1 p-0 text-caption text-muted">
        <li className="flex items-center gap-2">
          <span className="w-4 border-t-2 border-dashed border-text/70" aria-hidden="true" />
          hedef: hepsi
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-cell bg-accent-graphic" aria-hidden="true" />
          hedefe ulaştı
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-cell bg-accent-graphic/45" aria-hidden="true" />
          kısmen
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-cell bg-empty ring-1 ring-inset ring-line" aria-hidden="true" />
          yapılmadı
        </li>
      </ul>
    </Card>
  )
}
