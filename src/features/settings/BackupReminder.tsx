import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { store } from '../../data/store'
import { downloadBackup } from './downloadBackup'
import { backupDue, snoozeUntil } from './logic'
import { sheetErrorText } from './messages'

const DAY_MS = 86_400_000

const BTN =
  'inline-flex min-h-[var(--tap)] min-w-[var(--tap)] cursor-pointer items-center justify-center rounded-control border-0 bg-transparent px-2 text-footnote font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50'

/** One short line: "Son yedek 9 gün önce" or "Henüz yedek yok". */
function shortText(lastBackupAt: string | null | undefined, now: Date): string {
  const last = lastBackupAt ? Date.parse(lastBackupAt) : NaN
  if (Number.isNaN(last)) return 'Henüz yedek yok'
  return `Son yedek ${Math.max(1, Math.floor((now.getTime() - last) / DAY_MS))} gün önce`
}

/** Slim one-line weekly backup nudge (icon, text, İndir, Sonra). Renders nothing when no backup is due. */
export function BackupReminder({ className = '' }: { className?: string }) {
  const settings = useLiveQuery(() => store.getSettings(), [])
  const [now, setNow] = useState(() => new Date())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Re-check every minute so a finished snooze brings the banner back.
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(t)
  }, [])

  if (!settings || !backupDue(settings, now)) return null

  async function download() {
    setBusy(true)
    setError(null)
    try {
      await downloadBackup()
    } catch (e) {
      setError(sheetErrorText(e))
    } finally {
      setBusy(false)
    }
  }

  const later = () => {
    const until = snoozeUntil(new Date())
    void store.updateSettings((s) => ({ ...s, backupReminderSnoozedUntil: until }))
  }

  return (
    <section aria-label="Yedek hatırlatması" className={`flex flex-col ${className}`.trim()}>
      <div className="flex items-center gap-1 border-t border-line pl-1 text-muted">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="ml-1 shrink-0">
          <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14" />
        </svg>
        <p className="min-w-0 flex-1 truncate px-2 text-footnote">{shortText(settings.lastBackupAt, now)}</p>
        <button type="button" disabled={busy} onClick={() => void download()} className={`${BTN} text-accent-ink`}>
          İndir
        </button>
        <button type="button" onClick={later} className={`${BTN} text-muted`}>
          Sonra
        </button>
      </div>
      {error && (
        <p role="alert" className="pb-2 text-footnote text-danger">
          {error}
        </p>
      )}
    </section>
  )
}
