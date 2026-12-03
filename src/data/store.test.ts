import { beforeEach, describe, expect, it } from 'vitest'
import { RoutineDB } from './db'
import { createStore, type RoutineStore } from './store'

let store: RoutineStore
let n = 0

beforeEach(async () => {
  store = createStore(new RoutineDB(`test-${n++}`))
  await store.init()
})

describe('RoutineStore', () => {
  it('deleteRoutine removes only the routine row', async () => {
    const [first, second] = await store.listRoutines()
    await store.setCompletion(first.id, '2026-01-01', 'full')
    await store.deleteRoutine(first.id)
    const ids = (await store.listRoutines({ includeArchived: true })).map((r) => r.id)
    expect(ids).not.toContain(first.id)
    expect(ids).toContain(second.id)
    expect(await store.listCompletions('2026-01-01', '2026-01-01')).toHaveLength(1)
  })

  it('seeds eight routines once, with private singleton ids', async () => {
    await store.init()
    const routines = await store.listRoutines()
    expect(routines).toHaveLength(8)
    expect(routines[0].name).toBe('Sabit kalkış')
    expect(routines.every((r) => r.id.startsWith('#seed-'))).toBe(true)
    expect((await store.getSettings()).id).toBe('#me')
  })

  it('imports a pre-cloud backup (settings id "me")', async () => {
    const backup = await store.exportBackup()
    const legacy = { ...backup, settings: backup.settings.map((s) => ({ ...s, id: 'me', targetWake: '07:30' })) }
    const other = createStore(new RoutineDB(`test-${n++}`))
    await other.importBackup(JSON.parse(JSON.stringify(legacy)))
    expect((await other.getSettings()).targetWake).toBe('07:30')
  })

  it('keeps one completion per routine per day and can clear it', async () => {
    const [r] = await store.listRoutines()
    await store.setCompletion(r.id, '2026-11-14', 'min')
    await store.setCompletion(r.id, '2026-11-14', 'full')
    let got = await store.listCompletions('2026-11-14', '2026-11-14')
    expect(got).toHaveLength(1)
    expect(got[0].status).toBe('full')
    await store.setCompletion(r.id, '2026-11-14', null)
    got = await store.listCompletions('2026-11-14', '2026-11-14')
    expect(got).toHaveLength(0)
  })

  it('filters completions by inclusive date range', async () => {
    const [r] = await store.listRoutines()
    for (const d of ['2026-11-12', '2026-11-13', '2026-11-14']) await store.setCompletion(r.id, d, 'full')
    expect(await store.listCompletions('2026-11-13', '2026-11-14')).toHaveLength(2)
  })

  it('hides archived routines by default and reorders', async () => {
    const routines = await store.listRoutines()
    await store.archiveRoutine(routines[0].id)
    expect(await store.listRoutines()).toHaveLength(7)
    expect(await store.listRoutines({ includeArchived: true })).toHaveLength(8)
    const ids = (await store.listRoutines()).map((r) => r.id).reverse()
    await store.reorderRoutines(ids)
    expect((await store.listRoutines()).map((r) => r.id)).toEqual(ids)
  })

  it('round-trips a backup into an empty database', async () => {
    const [r] = await store.listRoutines()
    await store.setCompletion(r.id, '2026-11-14', 'full')
    await store.saveDayLog({ date: '2026-11-14', wokeAt: '08:12', bedAt: null, badDay: false })
    const backup = await store.exportBackup()
    const other = createStore(new RoutineDB(`test-${n++}`))
    await other.importBackup(JSON.parse(JSON.stringify(backup)))
    expect(await other.listRoutines()).toHaveLength(8)
    expect(await other.listCompletions('2026-11-14', '2026-11-14')).toHaveLength(1)
    expect((await other.getDayLog('2026-11-14')).wokeAt).toBe('08:12')
  })

  it('gives starter routines icons and identities', async () => {
    const routines = await store.listRoutines()
    expect(routines.every((r) => r.icon && r.identity)).toBe(true)
  })

  it('lists day logs in a date range with reflection fields', async () => {
    await store.saveDayLog({ date: '2026-11-15', wokeAt: null, bedAt: '23:50', badDay: false, reflection: 'Ders', firstTask: 'Lab' })
    await store.saveDayLog({ date: '2026-11-17', wokeAt: '08:00', bedAt: null, badDay: false })
    const logs = await store.listDayLogs('2026-11-14', '2026-11-16')
    expect(logs).toHaveLength(1)
    expect(logs[0].reflection).toBe('Ders')
  })

  it('stores focus sessions and notes', async () => {
    await store.saveFocusSession({ id: 'f1', routineId: '#seed-2', startedAt: '2026-11-16T10:00:00.000Z', plannedMin: 25, endedAt: null, driftCount: 2, intent: 'Bölüm 4' })
    expect(await store.listFocusSessions('2026-11-16T00:00:00.000Z')).toHaveLength(1)
    await store.saveNote({ id: 'n1', text: 'eski', createdAt: '2026-11-16T10:00:00.000Z' })
    await store.saveNote({ id: 'n2', text: 'yeni', createdAt: '2026-11-16T11:00:00.000Z' })
    expect((await store.listNotes()).map((n) => n.id)).toEqual(['n2', 'n1'])
    await store.deleteNote('n1')
    expect(await store.listNotes()).toHaveLength(1)
  })

  it('keeps every field when different parts of a day log are written at once', async () => {
    await store.updateDayLog('2026-11-18', (l) => ({ ...l, reflection: 'iyi', firstTask: 'kitap' }))
    await Promise.all([
      store.updateDayLog('2026-11-18', (l) => ({ ...l, wokeAt: '07:10' })),
      store.updateDayLog('2026-11-18', (l) => ({ ...l, study: { targetMin: 480, accumulatedMs: 0, runningSince: 1, entries: [] } })),
      store.updateDayLog('2026-11-18', (l) => ({ ...l, bedAt: '23:30' })),
    ])
    const log = await store.getDayLog('2026-11-18')
    expect(log).toMatchObject({ wokeAt: '07:10', bedAt: '23:30', reflection: 'iyi', firstTask: 'kitap' })
    expect(log.study?.runningSince).toBe(1)
  })

  it('keeps push ids when another setting changes at the same time', async () => {
    await Promise.all([
      store.updateSettings((s) => ({ ...s, push: { accountId: 'a', secret: 'b', followUp: true } })),
      store.updateSettings((s) => ({ ...s, targetWake: '06:45' })),
      store.updateSettings((s) => ({ ...s, timeZone: 'Europe/Skopje' })),
    ])
    const st = await store.getSettings()
    expect(st.push?.accountId).toBe('a')
    expect(st.targetWake).toBe('06:45')
    expect(st.timeZone).toBe('Europe/Skopje')
  })

  it('keeps to-do items apart from plain notes and updates them field by field', async () => {
    await store.saveNote({ id: 'n1', text: 'park', createdAt: '2026-12-01T10:00:00.000Z' })
    const a = await store.addTodo('Market', '2026-12-03')
    const b = await store.addTodo('ACP lab', '2026-12-03')
    expect((await store.listNotes()).map((n) => n.id)).toEqual(['n1'])
    expect((await store.listTodos()).map((t) => t.text)).toEqual(['Market', 'ACP lab'])
    expect(b.order).toBeGreaterThan(a.order)
    await Promise.all([
      store.updateTodo(a.id, (t) => ({ ...t, done: true, doneAt: '2026-12-04T07:00:00.000Z' })),
      store.updateTodo(a.id, (t) => ({ ...t, text: 'Market alışverişi' })),
    ])
    const [first] = await store.listTodos()
    expect(first).toMatchObject({ text: 'Market alışverişi', done: true, date: '2026-12-03' })
    await store.deleteTodos([a.id])
    expect((await store.listTodos()).map((t) => t.id)).toEqual([b.id])
    await store.restoreTodo(first)
    expect(await store.listTodos()).toHaveLength(2)
  })
})
