import { describe, expect, it } from 'vitest'
import {
  BREAK_PX,
  EDGE_PX,
  MIN_BLOCK_PX,
  PX_PER_MIN,
  blockHeight,
  buildRanges,
  layoutDay,
} from './layout'

const at = (h: number, m = 0) => h * 60 + m

describe('blockHeight', () => {
  it('scales with duration and never goes under the tap minimum', () => {
    expect(blockHeight()).toBe(30 * PX_PER_MIN)
    expect(blockHeight(10)).toBe(MIN_BLOCK_PX)
    expect(blockHeight(90)).toBe(90 * PX_PER_MIN)
  })
})

describe('buildRanges', () => {
  it('pads a lone routine and rounds to whole hours', () => {
    expect(buildRanges([{ id: 'a', minutes: at(9, 15) }])).toEqual([{ from: at(8), to: at(11) }])
  })
  it('keeps routines less than 2 h apart in one stretch', () => {
    const r = buildRanges([
      { id: 'a', minutes: at(8) },
      { id: 'b', minutes: at(10) },
    ])
    expect(r).toHaveLength(1)
  })
  it('splits when the gap is longer than 2 h', () => {
    const r = buildRanges([
      { id: 'a', minutes: at(8) },
      { id: 'b', minutes: at(14) },
    ])
    expect(r).toEqual([
      { from: at(7), to: at(9) },
      { from: at(13), to: at(15) },
    ])
  })
  it('is empty without routines', () => {
    expect(buildRanges([])).toEqual([])
  })
})

describe('layoutDay', () => {
  it('has no segments and no now marker for an empty day', () => {
    const l = layoutDay([], at(12))
    expect(l.segments).toEqual([])
    expect(l.now).toBeNull()
    expect(l.blocks).toEqual([])
  })

  it('positions blocks proportionally from the first padded hour', () => {
    const l = layoutDay([{ id: 'a', minutes: at(9) }, { id: 'b', minutes: at(10) }], null)
    // Stretch starts 08:00 (09:00 minus 30 min padding, rounded down).
    expect(l.segments[0].from).toBe(at(8))
    expect(l.blocks[0].top).toBe(EDGE_PX + 60 * PX_PER_MIN)
    expect(l.blocks[1].top - l.blocks[0].top).toBe(60 * PX_PER_MIN)
    expect(l.blocks[0].height).toBe(blockHeight())
  })

  it('uses a custom duration for height', () => {
    const l = layoutDay([{ id: 'a', minutes: at(9), durationMin: 60 }], null)
    expect(l.blocks[0].height).toBe(120)
  })

  it('puts blocks that would touch into side-by-side lanes', () => {
    const l = layoutDay(
      [
        { id: 'a', minutes: at(9) },
        { id: 'b', minutes: at(9, 10) },
        { id: 'c', minutes: at(9, 40) },
      ],
      null,
    )
    const by = Object.fromEntries(l.blocks.map((b) => [b.id, b]))
    expect(by.a.lane).toBe(0)
    expect(by.b.lane).toBe(1)
    expect(by.c.lane).toBe(0)
    expect(by.a.lanes).toBe(2)
    expect(by.c.lanes).toBe(1)
  })

  it('keeps back-to-back 30 min routines in one lane', () => {
    const l = layoutDay([{ id: 'a', minutes: at(9) }, { id: 'b', minutes: at(9, 30) }], null)
    expect(l.blocks.map((b) => b.lanes)).toEqual([1, 1])
  })

  it('folds a gap longer than 2 h into a break', () => {
    const l = layoutDay([{ id: 'a', minutes: at(8) }, { id: 'b', minutes: at(18) }], null)
    expect(l.segments).toHaveLength(2)
    expect(l.breaks).toHaveLength(1)
    expect(l.breaks[0].height).toBe(BREAK_PX)
    // 07:00-09:00 then 17:00-19:00: much shorter than the 12 h linear span.
    expect(l.height).toBeLessThan(12 * 60 * PX_PER_MIN)
    expect(l.segments[1].y).toBe(l.segments[0].y + l.segments[0].height + BREAK_PX)
    const b = l.blocks.find((x) => x.id === 'b')!
    expect(b.top).toBe(l.segments[1].y + 60 * PX_PER_MIN)
  })

  it('does not fold a gap of exactly 2 h', () => {
    const l = layoutDay([{ id: 'a', minutes: at(8) }, { id: 'b', minutes: at(10, 30) }], null)
    expect(l.breaks).toHaveLength(0)
  })

  it('emits an hour mark per whole hour inside each stretch', () => {
    const l = layoutDay([{ id: 'a', minutes: at(8) }, { id: 'b', minutes: at(18) }], null)
    expect(l.hours.map((h) => h.hour)).toEqual([7, 8, 9, 17, 18, 19])
  })

  describe('now', () => {
    const items = [{ id: 'a', minutes: at(8) }, { id: 'b', minutes: at(18) }]
    it('sits at its linear position inside a stretch', () => {
      const l = layoutDay(items, at(8, 30))
      expect(l.now).toEqual({ y: l.segments[0].y + 90 * PX_PER_MIN, clamped: false })
    })
    it('sits in the middle of a folded gap', () => {
      const l = layoutDay(items, at(13))
      expect(l.now!.y).toBe(l.breaks[0].y + BREAK_PX / 2)
      expect(l.now!.clamped).toBe(false)
    })
    it('clamps to the top before the first stretch', () => {
      const l = layoutDay(items, at(5))
      expect(l.now).toEqual({ y: l.segments[0].y, clamped: true })
    })
    it('clamps to the bottom after the last stretch', () => {
      const l = layoutDay(items, at(23))
      const s = l.segments[1]
      expect(l.now).toEqual({ y: s.y + s.height, clamped: true })
    })
    it('is hidden when null', () => {
      expect(layoutDay(items, null).now).toBeNull()
    })
  })

  it('grows the height to hold a block that ends past its stretch', () => {
    const l = layoutDay([{ id: 'a', minutes: at(23, 50) }], null)
    const b = l.blocks[0]
    expect(l.height).toBeGreaterThanOrEqual(b.top + b.height)
  })
})
