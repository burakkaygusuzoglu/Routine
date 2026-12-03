import { describe, expect, it } from 'vitest'
import type { StreakInfo } from '../../domain/streak'
import { JOKER_USED_TEXT, streakCardText, streakEndedText, streakSentence } from './streakCopy'

const info = (over: Partial<StreakInfo>): StreakInfo => ({ current: 0, best: 0, jokerDays: [], jokerUsed: false, state: 'none', ...over })

describe('streak copy', () => {
  it('ended line is kind and shows the best', () => {
    expect(streakEndedText(21)).toBe('Seri durdu · en iyi: 21 gün. Bugün yeniden başla.')
    expect(streakSentence(info({ state: 'ended', best: 21 }))).toBe('Seri durdu · en iyi: 21 gün. Bugün yeniden başla.')
  })
  it('joker line', () => {
    expect(streakSentence(info({ state: 'joker', current: 5, best: 8, jokerUsed: true }))).toBe(
      `Seri: 5 gün · En iyi: 8 gün. ${JOKER_USED_TEXT}`,
    )
    expect(JOKER_USED_TEXT).toBe('Bu haftaki jokerini kullandın, seri devam ediyor.')
  })
  it('card text', () => {
    expect(streakCardText(info({ current: 12, best: 21, state: 'active' }))).toBe('Seri 12 gün · En iyi 21')
    expect(streakCardText(info({ best: 9, state: 'ended' }))).toBe('Seri durdu · en iyi 9 gün')
    expect(streakCardText(info({}))).toBe('Henüz seri yok')
  })
  it('has no sentence without a streak history', () => {
    expect(streakSentence(info({}))).toBeNull()
  })
})
