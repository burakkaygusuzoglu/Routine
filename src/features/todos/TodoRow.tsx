import { useEffect, useId, useRef, useState } from 'react'
import { CheckIcon } from '../../ui'
import { TrashIcon } from './icons'
import { TONES, type Tone } from './tones'
import type { Todo } from '../../domain/types'

interface Props {
  todo: Todo
  tone?: Tone
  /** "Dünden" style tag for carried-over items. */
  tag?: string | null
  /** Hide the tick (Night "Yarın için" only plans). */
  showTick?: boolean
  editing: boolean
  /** Play the pop animation: this row was just ticked. */
  popped?: boolean
  onToggle: () => void
  onEdit: () => void
  onCommit: (text: string) => void
  onCancel: () => void
  onDelete: () => void
}

/** One to-do: round tick, text (tap to edit in place), optional tag and delete. */
export function TodoRow({ todo, tone = 'day', tag, showTick = true, editing, popped, onToggle, onEdit, onCommit, onCancel, onDelete }: Props) {
  const c = TONES[tone]
  const textId = useId()
  const done = todo.done
  return (
    <li className="flex min-h-11 items-center gap-1">
      {showTick && (
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={todo.text}
          onClick={onToggle}
          className={`group flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${c.focus}`}
        >
          {done ? (
            <span
              className={`flex size-[28px] items-center justify-center rounded-full ${c.fill} ${popped ? 'transition-[scale,opacity] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] starting:scale-50 starting:opacity-0 motion-reduce:transition-none' : ''}`}
            >
              <CheckIcon width={17} height={17} strokeWidth={3} />
            </span>
          ) : (
            <span
              className={`size-[26px] rounded-full border-2 border-solid transition-transform duration-150 group-active:scale-90 motion-reduce:transition-none ${c.ring}`}
            />
          )}
        </button>
      )}

      {editing ? (
        <EditField initial={todo.text} tone={tone} onCommit={onCommit} onCancel={onCancel} />
      ) : done ? (
        <span id={textId} className={`min-w-0 flex-1 break-words py-2 text-body line-through decoration-1 ${c.muted} ${showTick ? '' : 'pl-3'}`}>
          {todo.text}
        </span>
      ) : (
        <button
          type="button"
          onClick={onEdit}
          className={`flex min-h-11 min-w-0 flex-1 cursor-pointer flex-col items-start justify-center border-0 bg-transparent py-1.5 pr-1 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 ${c.focus} ${c.text} ${showTick ? '' : 'pl-3'}`}
        >
          <span id={textId} className="break-words text-body">
            {todo.text}
          </span>
          {tag && <span className={`text-caption ${c.muted}`}>{tag}</span>}
        </button>
      )}

      <button
          type="button"
          aria-label="Sil"
          aria-describedby={textId}
          // While editing, keep the field focused so the tap is a delete, not a save-and-shift.
          onPointerDown={editing ? (e) => e.preventDefault() : undefined}
          onClick={onDelete}
          className={`flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 opacity-70 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:-outline-offset-2 ${c.muted} ${c.focus}`}
        >
          <TrashIcon />
        </button>
    </li>
  )
}

/** In-place editor: Enter or blur saves, Escape cancels, empty text deletes. */
function EditField({ initial, tone, onCommit, onCancel }: { initial: string; tone: Tone; onCommit: (t: string) => void; onCancel: () => void }) {
  const c = TONES[tone]
  const [value, setValue] = useState(initial)
  const settled = useRef(false)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
  }, [])
  const finish = (save: boolean) => {
    if (settled.current) return
    settled.current = true
    if (save) onCommit(value)
    else onCancel()
  }
  return (
    <input
      ref={ref}
      type="text"
      value={value}
      aria-label="Yapılacağı düzenle"
      autoComplete="off"
      autoCapitalize="sentences"
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          finish(true)
        } else if (e.key === 'Escape') {
          e.preventDefault()
          finish(false)
        }
      }}
      onBlur={() => finish(true)}
      className={`min-h-11 min-w-0 flex-1 rounded-control border-0 px-3 text-body focus:outline-2 focus:-outline-offset-2 ${c.field}`}
    />
  )
}
