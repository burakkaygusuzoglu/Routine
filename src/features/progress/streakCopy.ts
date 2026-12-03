import type { StreakInfo } from '../../domain/streak'

/** Shown while the weekly joker covers a missed day. Never blaming. */
export const JOKER_USED_TEXT = 'Bu haftaki jokerini kullandın, seri devam ediyor.'

/** Short badge for calendars and cards. */
export const JOKER_BADGE = 'joker kullanıldı'

/** "Seri durdu · en iyi: 21 gün. Bugün yeniden başla." */
export function streakEndedText(best: number): string {
  return `Seri durdu · en iyi: ${best} gün. Bugün yeniden başla.`
}

/** "Seri 12 gün · En iyi 21" for cards; kind wording when there is no running streak. */
export function streakCardText(info: StreakInfo): string {
  if (info.current > 0) return `Seri ${info.current} gün · En iyi ${info.best}`
  if (info.best > 0) return `Seri durdu · en iyi ${info.best} gün`
  return 'Henüz seri yok'
}

/**
 * Full sentence(s) for a header line: running streak (with best), joker note,
 * the kind "stopped" line, or null when there is nothing yet.
 */
export function streakSentence(info: StreakInfo): string | null {
  switch (info.state) {
    case 'active':
      return `Seri: ${info.current} gün · En iyi: ${info.best} gün`
    case 'joker':
      return `Seri: ${info.current} gün · En iyi: ${info.best} gün. ${JOKER_USED_TEXT}`
    case 'ended':
      return streakEndedText(info.best)
    default:
      return null
  }
}
