import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useMemo, useRef, useState } from 'react'
import { store } from '../../data/store'
import type { DateKey } from '../../domain/types'
import { carriedOver, visibleTodos } from './logic'
import { TodoInput } from './TodoInput'
import { TodoRow } from './TodoRow'
import { TodoToast, useTodoToast } from './useTodoToast'
import { useTodoActions } from './useTodoActions'

const POP_MS = 700

/** "Yapılacaklar": write what must be done today, tick it off later. Lives under the Today hero. */
export function TodoCard({ today }: { today: DateKey }) {
  const todos = useLiveQuery(() => store.listTodos(), [])
  const toast = useTodoToast()
  const actions = useTodoActions(toast.show)
  const [editingId, setEditingId] = useState<string | null>(null)
  const popped = useRef(new Set<string>())

  const { open, doneToday } = useMemo(() => visibleTodos(todos ?? [], today), [todos, today])

  const tick = useCallback(
    (id: string, wasDone: boolean) => {
      if (!wasDone) {
        popped.current.add(id)
        setTimeout(() => popped.current.delete(id), POP_MS)
      }
    },
    [],
  )

  if (!todos) return null

  const total = open.length + doneToday.length
  const progress = total === 0 ? 0 : doneToday.length / total
  const subtitle =
    open.length > 0 ? `${open.length} açık` : doneToday.length > 0 ? 'Hepsi tamam' : 'Bugün için liste boş'

  const commit = (id: string) => (text: string) => {
    setEditingId(null)
    const t = todos.find((x) => x.id === id)
    if (t) void actions.rename(t, text)
  }

  return (
    <section aria-label="Yapılacaklar" className="flex flex-col gap-3 rounded-card bg-surface p-4">
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-headline font-bold">Yapılacaklar</h2>
          <p className="text-footnote text-muted">{subtitle}</p>
        </div>
        {total > 0 && (
          <span
            aria-label={`${doneToday.length}/${total} tamamlandı`}
            className="shrink-0 rounded-full bg-raised px-3 py-1 text-footnote font-semibold tabular-nums"
          >
            {doneToday.length}/{total}
          </span>
        )}
      </header>

      {total > 0 && (
        <div aria-hidden="true" className="-mt-1 h-1 overflow-hidden rounded-full bg-raised">
          <div
            className="h-full rounded-full bg-accent-graphic transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      )}

      <TodoInput
        label="Ne yapacaksın?"
        placeholder="Ne yapacaksın?"
        onAdd={(text) => actions.add(text, today)}
      />

      {total === 0 && (
        <p className="text-footnote text-muted">Bugün yapacaklarını yaz. Sonra tek tek işaretlersin.</p>
      )}

      {open.length > 0 && (
        <ul aria-label="Açık yapılacaklar" className="m-0 flex list-none flex-col divide-y divide-line p-0">
          {open.map((t) => (
            <TodoRow
              key={t.id}
              todo={t}
              tag={carriedOver(t, today)}
              editing={editingId === t.id}
              onToggle={() => {
                tick(t.id, t.done)
                void actions.toggle(t)
              }}
              onEdit={() => setEditingId(t.id)}
              onCommit={commit(t.id)}
              onCancel={() => setEditingId(null)}
              onDelete={() => {
                setEditingId(null)
                void actions.remove(t)
              }}
            />
          ))}
        </ul>
      )}

      {doneToday.length > 0 && (
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-footnote font-semibold text-muted">Bugün tamamlananlar</h3>
            <button
              type="button"
              onClick={() => void actions.clear(doneToday)}
              className="min-h-11 cursor-pointer rounded-control border-0 bg-transparent px-2 text-footnote font-semibold text-accent-ink focus-visible:outline-2 focus-visible:outline-accent"
            >
              Tamamlananları temizle
            </button>
          </div>
          <ul aria-label="Tamamlananlar" className="m-0 flex list-none flex-col divide-y divide-line p-0">
            {doneToday.map((t) => (
              <TodoRow
                key={t.id}
                todo={t}
                editing={false}
                popped={popped.current.has(t.id)}
                onToggle={() => void actions.toggle(t)}
                onEdit={() => undefined}
                onCommit={() => undefined}
                onCancel={() => undefined}
                onDelete={() => void actions.remove(t)}
              />
            ))}
          </ul>
        </div>
      )}

      <TodoToast toast={toast} />
    </section>
  )
}
