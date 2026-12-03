import { useEffect, useId, useRef, useState, type FocusEvent, type ReactNode } from 'react'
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
  /** Small marker in the tick's place for rows that cannot be ticked yet (planned for tomorrow). */
  glyph?: ReactNode
  /** Shown while editing: moves the item to another day ("Yarına ertele", "Bugüne al"). */
  moveLabel?: string
  onMove?: () => void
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
export function TodoRow({ todo, tone = 'day', tag, showTick = true, glyph, moveLabel, onMove, editing, popped, onToggle, onEdit, onCommit, onCancel, onDelete }: Props) {
  const c = TONES[tone]
  const textId = useId()
  const done = todo.done
  const [draft, setDraft] = useState(todo.text)
  const settled = useRef(false)
  const begin = () => {
    setDraft(todo.text)
    settled.current = false
    onEdit()
  }
  const finish = (save: boolean) => {
    if (settled.current) return
    settled.current = true
    if (save) onCommit(draft)
    else onCancel()
  }
  const move = () => {
    finish(true)
    onMove?.()
  }
  // Leaving the whole row (not just the field) saves; moving to its buttons keeps editing.
  const leave = (e: FocusEvent<HTMLLIElement>) => {
    if (editing && !e.currentTarget.contains(e.relatedTarget as Node | null)) finish(true)
  }
  const lead = !showTick && glyph ? (
    <span aria-hidden="true" className={`flex size-11 shrink-0 items-center justify-center ${c.muted}`}>
      {glyph}
    </span>
  ) : null
  const indent = showTick || glyph ? '' : 'pl-3'
  return (
    <li onBlur={leave} className="flex flex-wrap items-center gap-x-1">
      {lead}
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
        <EditField value={draft} tone={tone} onChange={setDraft} onSave={() => finish(true)} onCancel={() => finish(false)} />
      ) : done ? (
        <span id={textId} className={`min-w-0 flex-1 py-2 text-body [overflow-wrap:anywhere] line-through decoration-1 ${c.muted} ${indent}`}>
          {todo.text}
        </span>
      ) : (
        <button
          type="button"
          onClick={begin}
          className={`flex min-h-11 min-w-0 flex-1 cursor-pointer flex-col items-start justify-center border-0 bg-transparent py-1.5 pr-1 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 ${c.focus} ${c.text} ${indent}`}
        >
          <span id={textId} className="min-w-0 max-w-full text-body [overflow-wrap:anywhere]">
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

      {editing && onMove && moveLabel && (
        <div className={`flex basis-full ${showTick || glyph ? 'pl-11' : 'pl-3'}`}>
          <button
            type="button"
            onPointerDown={(e) => e.preventDefault()}
            onClick={move}
            className={`min-h-11 cursor-pointer rounded-control border-0 bg-transparent px-3 text-footnote font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 ${c.link} ${c.focus}`}
          >
            {moveLabel}
          </button>
        </div>
      )}
    </li>
  )
}

/** In-place editor: Enter saves, Escape cancels; the row saves when focus leaves it. Empty text deletes. */
function EditField({ value, tone, onChange, onSave, onCancel }: { value: string; tone: Tone; onChange: (t: string) => void; onSave: () => void; onCancel: () => void }) {
  const c = TONES[tone]
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
  }, [])
  return (
    <input
      ref={ref}
      type="text"
      value={value}
      aria-label="Yapılacağı düzenle"
      autoComplete="off"
      autoCapitalize="sentences"
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          onSave()
        } else if (e.key === 'Escape') {
          e.preventDefault()
          onCancel()
        }
      }}
      className={`min-h-11 min-w-0 flex-1 rounded-control border-0 px-3 text-body focus:outline-2 focus:-outline-offset-2 ${c.field}`}
    />
  )
}
