import { useRef, useState, type ClipboardEvent, type FormEvent } from 'react'
import { PlusIcon } from './icons'
import { parseQuickAdd } from './logic'
import { TONES, type Tone } from './tones'

interface Props {
  tone?: Tone
  label: string
  placeholder: string
  onAdd: (text: string) => Promise<unknown> | void
}

/** Single-line quick add. Enter keeps focus, so the phone keyboard stays up for the next item. */
export function TodoInput({ tone = 'day', label, placeholder, onAdd }: Props) {
  const c = TONES[tone]
  const [value, setValue] = useState('')
  const input = useRef<HTMLInputElement>(null)

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    const text = value
    if (parseQuickAdd(text).length === 0) {
      setValue('')
      return
    }
    setValue('')
    void onAdd(text)
    input.current?.focus()
  }

  // A single-line input would glue pasted lines together; add one item per line instead.
  const paste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text')
    if (!/[\r\n]/.test(text)) return
    e.preventDefault()
    void onAdd(text)
  }

  const canAdd = parseQuickAdd(value).length > 0
  return (
    <form onSubmit={submit} className="flex items-center gap-2">
      <input
        ref={input}
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onPaste={paste}
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        autoCapitalize="sentences"
        enterKeyHint="enter"
        className={`min-h-11 min-w-0 flex-1 rounded-control border-0 px-3 text-body focus:outline-2 focus:-outline-offset-2 ${c.field}`}
      />
      <button
        type="submit"
        aria-label="Ekle"
        disabled={!canAdd}
        // Keep the input focused: without this the tap blurs it and the keyboard closes.
        onPointerDown={(e) => e.preventDefault()}
        className={`flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 p-0 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default disabled:opacity-40 motion-reduce:transition-none ${c.add} ${c.focus}`}
      >
        <PlusIcon />
      </button>
    </form>
  )
}
