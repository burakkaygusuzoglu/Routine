import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { store } from '../../data/store'
import type { DateKey } from '../../domain/types'
import { plannedFor, tomorrowKey } from './logic'
import { TONES } from './tones'
import { TodoInput } from './TodoInput'
import { TodoRow } from './TodoRow'
import { TodoToast, useTodoToast } from './useTodoToast'
import { useTodoActions } from './useTodoActions'

const c = TONES.night

/** Night mode "Yarın için": plan tomorrow's to-dos; they show up on Today when the day comes. */
export function TomorrowPlanner({ today }: { today: DateKey }) {
  const tomorrow = tomorrowKey(today)
  const todos = useLiveQuery(() => store.listTodos(), [])
  const toast = useTodoToast()
  const actions = useTodoActions(toast.show)
  const [editingId, setEditingId] = useState<string | null>(null)
  const planned = useMemo(() => plannedFor(todos ?? [], tomorrow), [todos, tomorrow])

  return (
    <section aria-label="Yarın için" className={`flex flex-col gap-2 rounded-card p-4 ${c.card}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-footnote font-semibold text-night-muted">Yarın için</h2>
        {planned.length > 0 && <span className="text-footnote tabular-nums text-night-muted">{planned.length}</span>}
      </div>
      <TodoInput
        tone="night"
        label="Yarın için ne yapacaksın?"
        placeholder="Yarın ne yapacaksın?"
        onAdd={(text) => actions.addPlanned(text, 'tomorrow', today)}
      />
      {planned.length > 0 ? (
        <ul aria-label="Yarının yapılacakları" className={`m-0 flex list-none flex-col divide-y p-0 ${c.divide}`}>
          {planned.map((t) => (
            <TodoRow
              key={t.id}
              todo={t}
              tone="night"
              showTick={false}
              editing={editingId === t.id}
              onToggle={() => undefined}
              onEdit={() => setEditingId(t.id)}
              onCommit={(text) => {
                setEditingId(null)
                void actions.rename(t, text)
              }}
              onCancel={() => setEditingId(null)}
              onDelete={() => {
                setEditingId(null)
                void actions.remove(t)
              }}
            />
          ))}
        </ul>
      ) : (
        <p className="text-footnote text-night-muted">Yazdıkların sabah Bugün sayfasında seni bekler.</p>
      )}
      <TodoToast toast={toast} tone="night" />
    </section>
  )
}
