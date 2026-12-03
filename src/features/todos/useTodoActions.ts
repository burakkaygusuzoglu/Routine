import { useMemo } from 'react'
import { store } from '../../data/store'
import type { DateKey, Todo } from '../../domain/types'
import { parseQuickAdd } from './logic'

type Show = (message: string, restore: () => Promise<void>) => void

export interface TodoActions {
  add: (text: string, date: DateKey) => Promise<number>
  toggle: (todo: Todo) => Promise<void>
  /** Saves new text; empty text deletes the item (with undo). */
  rename: (todo: Todo, text: string) => Promise<void>
  remove: (todo: Todo) => Promise<void>
  clear: (todos: Todo[]) => Promise<void>
}

/** Every write goes through the store, so the other device sees it through sync. */
export function useTodoActions(show: Show): TodoActions {
  return useMemo<TodoActions>(() => {
    const remove = async (todo: Todo) => {
      await store.deleteTodos([todo.id])
      show('Silindi', () => store.restoreTodo(todo))
    }
    return {
      async add(text, date) {
        const items = parseQuickAdd(text)
        // One at a time: the store gives each a higher order than the last.
        for (const item of items) await store.addTodo(item, date)
        return items.length
      },
      async toggle(todo) {
        const now = new Date().toISOString()
        await store.updateTodo(todo.id, (t) =>
          t.done ? { ...t, done: false, doneAt: null } : { ...t, done: true, doneAt: now },
        )
      },
      async rename(todo, text) {
        const [next] = parseQuickAdd(text)
        if (next === undefined) return remove(todo)
        if (next === todo.text) return
        await store.updateTodo(todo.id, (t) => ({ ...t, text: next }))
      },
      remove,
      async clear(todos) {
        if (todos.length === 0) return
        await store.deleteTodos(todos.map((t) => t.id))
        show(
          todos.length === 1 ? 'Tamamlanan temizlendi' : `${todos.length} tamamlanan temizlendi`,
          async () => {
            for (const t of todos) await store.restoreTodo(t)
          },
        )
      },
    }
  }, [show])
}
