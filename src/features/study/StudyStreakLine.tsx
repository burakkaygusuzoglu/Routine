import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { store } from '../../data/store'
import { addDays } from '../../domain/date'
import type { DateKey, StudyDay } from '../../domain/types'
import { streakSentence } from '../progress/streakCopy'
import { studyStreakInfo } from './insights'

interface Props {
  today: DateKey
  /** Day of the live session (yesterday while a session runs past midnight). */
  liveDate: DateKey
  study: StudyDay | undefined
  now: number
}

/** Header line of Çalışma: streak with best, the weekly joker note, or the kind "stopped" line. */
export function StudyStreakLine({ today, liveDate, study, now }: Props) {
  const logs = useLiveQuery(() => store.listDayLogs(addDays(today, -400), today), [today])
  const byDay = useMemo(() => new Map((logs ?? []).map((l) => [l.date, l.study])), [logs])
  const info = logs && study ? studyStreakInfo((d) => (d === liveDate ? study : byDay.get(d)), today, now) : null
  const text = info ? streakSentence(info) : null
  return (
    <p className="m-0 mt-1 text-footnote text-muted">
      {text ? (
        <span className={info?.state === 'ended' ? undefined : 'text-accent-ink'}>{text}</span>
      ) : (
        'Hedefe ulaştığın günler seri olur'
      )}
    </p>
  )
}
