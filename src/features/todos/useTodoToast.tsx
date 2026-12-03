import { useCallback, useEffect, useState } from 'react'
import { TONES, type Tone } from './tones'

export const TODO_UNDO_MS = 6000

export interface TodoToastEntry {
  key: number
  message: string
  restore: () => Promise<void>
}

export interface TodoToastControls {
  entry: TodoToastEntry | null
  show: (message: string, restore: () => Promise<void>) => void
  dismiss: () => void
  undo: () => void
}

let counter = 0

/** One undo toast at a time: a new deletion replaces the previous one. */
export function useTodoToast(): TodoToastControls {
  const [entry, setEntry] = useState<TodoToastEntry | null>(null)
  const show = useCallback((message: string, restore: () => Promise<void>) => {
    counter += 1
    setEntry({ key: counter, message, restore })
  }, [])
  const dismiss = useCallback(() => setEntry(null), [])
  const undo = useCallback(() => {
    if (!entry) return
    setEntry(null)
    void entry.restore()
  }, [entry])
  return { entry, show, dismiss, undo }
}

/** Toast above the tab bar. The live region stays mounted so screen readers announce each message. */
export function TodoToast({ toast, tone = 'day' }: { toast: TodoToastControls; tone?: Tone }) {
  const { entry, undo, dismiss } = toast
  const key = entry?.key
  const c = TONES[tone]
  useEffect(() => {
    if (key === undefined) return
    const id = setTimeout(dismiss, TODO_UNDO_MS)
    return () => clearTimeout(id)
  }, [key, dismiss])

  const bottom =
    tone === 'night'
      ? 'bottom-[calc(var(--safe-bottom)+16px)]'
      : 'bottom-[calc(var(--safe-bottom)+var(--spacing)*18)] min-[900px]:bottom-6'
  return (
    <div role="status" aria-live="polite" className={`pointer-events-none fixed inset-x-4 z-20 flex justify-center ${bottom}`}>
      {entry && (
        <div
          key={entry.key}
          className={`pointer-events-auto flex w-full max-w-[420px] items-center justify-between gap-3 rounded-card border py-1 pl-4 pr-1 transition-[opacity,translate] duration-200 starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none ${c.toast}`}
        >
          <span className="min-w-0 truncate text-footnote">{entry.message}</span>
          <button
            type="button"
            onClick={undo}
            className={`min-h-11 min-w-11 shrink-0 cursor-pointer rounded-control px-3 text-body font-semibold ${c.toastAction} focus-visible:outline-2 ${c.focus}`}
          >
            Geri al
          </button>
        </div>
      )}
    </div>
  )
}
