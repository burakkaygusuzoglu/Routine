import type { RoutineColor } from '../design/palette'
import type { RoutineIconName } from '../design/routineIcons'

/** Local calendar day, "YYYY-MM-DD". Never derived from UTC. */
export type DateKey = string
/** Local clock time, "HH:MM" (24h). */
export type ClockTime = string

/** What a routine's time is tied to. */
export type AnchorType = 'wake' | 'fixed' | 'bedtime'

export interface Routine {
  id: string
  name: string
  color: RoutineColor
  /** The two-minute version that still counts on a bad day. */
  minText: string
  anchor: AnchorType
  /** Used when anchor is 'fixed'. */
  fixedTime: ClockTime | null
  /** Minutes after waking ('wake') or before bedtime ('bedtime'). */
  offsetMin: number
  /** Scheduled weekdays, 0 = Monday ... 6 = Sunday. */
  days: number[]
  /** Include this routine in the iPhone Calendar export (Faz 2). */
  calendarAlarm: boolean
  sort: number
  createdAt: string
  archivedAt: string | null
  /** Icon key from src/design/routineIcons.tsx; undefined shows the default. */
  icon?: RoutineIconName
  /** Identity this routine votes for, e.g. "disiplinli biri". Optional. */
  identity?: string
}

export type CompletionStatus = 'full' | 'min' | 'skipped'

export interface Completion {
  /** `${routineId}|${date}` so one routine has at most one entry per day. */
  id: string
  routineId: string
  date: DateKey
  status: CompletionStatus
  /** ISO timestamp of the check-off. */
  at: string
}

export interface DayLog {
  date: DateKey
  wokeAt: ClockTime | null
  bedAt: ClockTime | null
  badDay: boolean
  /** Night mode: answer to "Bugün seni en çok ne zorladı?" */
  reflection?: string
  /** Night mode: the first task for the next morning. */
  firstTask?: string
  /** Study timer for this day (synced, so it continues on every device). */
  study?: StudyDay
}

export interface StudyEntry {
  id: string
  /** What was studied, e.g. "Network". */
  text: string
  /** Optional duration the person attached to the note. */
  minutes: number | null
  /** ISO timestamp. */
  at: string
  /** Optional subject label, one of Settings.studySubjects (e.g. "Network"). */
  subject?: string
}

export interface StudyDay {
  /** Daily study target in minutes. */
  targetMin: number
  /** Time already counted, excluding the running stretch. */
  accumulatedMs: number
  /** Epoch ms when the current stretch started; null when paused. */
  runningSince: number | null
  entries: StudyEntry[]
}

export interface Settings {
  /** Private singleton id: one settings object per account. */
  id: '#me'
  targetWake: ClockTime
  targetBed: ClockTime
  lastBackupAt: string | null
  /** Name given at sign-up; optional. */
  displayName?: string
  /** Last iPhone Calendar export: when, and a signature of the exported schedule. */
  calendarExport?: { at: string; signature: string }
  /**
   * Push reminders, shared by every device of the account (settings sync).
   * accountId and secret are random and identify the account to the push server.
   */
  push?: { accountId: string; secret: string; followUp: boolean }
  /** IANA zone the whole app runs in ('' or undefined: the device's zone). Syncs to every device. */
  timeZone?: string
  /** Default daily study target in minutes (8 h if unset). */
  studyTargetMin?: number
  /** Study subjects offered as quick labels (defaults to DEFAULT_STUDY_SUBJECTS when unset). */
  studySubjects?: string[]
  /** Break reminder while the study timer runs, in minutes of focus (0 or unset: off). */
  studyBreakMin?: number
  /** ISO timestamp until which the weekly backup reminder is snoozed. */
  backupReminderSnoozedUntil?: string | null
}

export const DEFAULT_STUDY_SUBJECTS = ['Network', 'Okul', 'TryHackMe', 'Yazılım']

/** Faz 3. */
export interface FocusSession {
  id: string
  routineId: string | null
  startedAt: string
  plannedMin: number
  endedAt: string | null
  driftCount: number
  intent: string
}

/** Faz 3: thought parking lot. */
/**
 * Notes table rows. Plain notes are "park edilen düşünceler" (focus and night mode).
 * Rows with kind 'todo' are to-do items ("Yapılacaklar"); they share the table so no
 * schema change is needed for the synced database.
 */
export interface Note {
  id: string
  text: string
  createdAt: string
  /** 'todo' for to-do items; absent for plain notes. */
  kind?: 'todo'
  /** To-do: ticked. */
  done?: boolean
  /** To-do: ISO time it was ticked, null when open. */
  doneAt?: string | null
  /** To-do: the day it was planned for. Open items stay visible on later days until ticked. */
  date?: DateKey
  /** To-do: manual order, ascending. */
  order?: number
}

export type Todo = Note & { kind: 'todo'; done: boolean; doneAt: string | null; date: DateKey; order: number }

export interface Backup {
  app: 'routine'
  version: 1
  exportedAt: string
  routines: Routine[]
  completions: Completion[]
  dayLogs: DayLog[]
  settings: Settings[]
  focusSessions: FocusSession[]
  notes: Note[]
}
