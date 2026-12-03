import { useMemo } from 'react'
import { store } from '../../data/store'
import type { DateKey, Todo } from '../../domain/types'
import { parsePlannedAdd, parseQuickAdd, tomorrowKey, type PlanDay } from './logic'

type Show = (message: string, restore: () => Promise<void>) => void

export interface TodoActions {
  add: (text: string, date: DateKey) => Promise<number>
  /**
   * Adds typed or pasted text; a "yarın" prefix sends a line to tomorrow. With `announce`, items
   * that went to tomorrow get a "Yarına eklendi" toast (with undo).
   */
  addPlanned: (text: string, day: PlanDay, today: DateKey, announce?: boolean) => Promise<void>
  /** Moves an open item to another day, with undo. */
  move: (todo: Todo, date: DateKey, message: string) => Promise<void>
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
      async addPlanned(text, day, today, announce = false) {
        const tomorrow = tomorrowKey(today)
        const added: Todo[] = []
        // One at a time: the store gives each a higher order than the last.
        for (const item of parsePlannedAdd(text, day)) {
          const todo = await store.addTodo(item.text, item.day === 'tomorrow' ? tomorrow : today)
          if (item.day === 'tomorrow') added.push(todo)
        }
        if (announce && added.length > 0) {
          show(added.length === 1 ? 'Yarına eklendi' : `${added.length} iş yarına eklendi`, () =>
            store.deleteTodos(added.map((t) => t.id)),
          )
        }
      },
      async move(todo, date, message) {
        const from = todo.date
        await store.updateTodo(todo.id, (t) => ({ ...t, date }))
        show(message, () => store.updateTodo(todo.id, (t) => ({ ...t, date: from })))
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
