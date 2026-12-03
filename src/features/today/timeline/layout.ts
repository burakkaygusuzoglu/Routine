/**
 * Pure layout for the "Gün Çizgisi" day line. Everything here is minutes in,
 * CSS px out; no React, no DOM.
 */

/** Pixels per minute: a 30 minute routine is 60 px tall. */
export const PX_PER_MIN = 2
/** Routines without a duration are treated as this long. */
export const DEFAULT_DURATION_MIN = 30
/** Shortest block, so it stays easy to tap. */
export const MIN_BLOCK_PX = 56
/** A gap between routines longer than this is folded into a break. */
export const GAP_MIN = 120
/** Context kept before the first and after the last routine of a stretch. */
export const PAD_MIN = 30
/** Height of a folded gap. */
export const BREAK_PX = 48
/** Space above the first and below the last stretch. */
export const EDGE_PX = 16

export interface TimelineItem {
  id: string
  /** Start, minutes since midnight. */
  minutes: number
  /** Nominal length in minutes; defaults to DEFAULT_DURATION_MIN. */
  durationMin?: number
}

/** A visible stretch of the day, in whole hours, drawn at a linear scale. */
export interface Segment {
  /** Minutes since midnight, multiples of 60. */
  from: number
  to: number
  /** Pixel offset of `from`. */
  y: number
  height: number
}

export interface HourMark {
  hour: number
  y: number
}

export interface BreakMark {
  y: number
  height: number
}

export interface PlacedBlock {
  id: string
  top: number
  height: number
  /** Side-by-side column inside its overlap group, and the group's column count. */
  lane: number
  lanes: number
}

export interface NowMark {
  y: number
  /** True when now is before the first stretch or after the last (pinned to its edge). */
  clamped: boolean
}

export interface DayLayout {
  segments: Segment[]
  hours: HourMark[]
  breaks: BreakMark[]
  blocks: PlacedBlock[]
  now: NowMark | null
  height: number
}

export function blockHeight(durationMin: number = DEFAULT_DURATION_MIN): number {
  return Math.max(MIN_BLOCK_PX, Math.round(durationMin * PX_PER_MIN))
}

function clampMinutes(m: number): number {
  return Math.min(1439, Math.max(0, m))
}

/** Visible stretches of the day: clusters of routines, padded and rounded to whole hours. */
export function buildRanges(items: TimelineItem[]): { from: number; to: number }[] {
  const sorted = items
    .map((i) => ({ start: clampMinutes(i.minutes), dur: i.durationMin ?? DEFAULT_DURATION_MIN }))
    .sort((a, b) => a.start - b.start)
  const clusters: { start: number; end: number }[] = []
  for (const it of sorted) {
    const last = clusters[clusters.length - 1]
    if (last && it.start - last.end <= GAP_MIN) {
      last.end = Math.max(last.end, it.start + it.dur)
    } else {
      clusters.push({ start: it.start, end: it.start + it.dur })
    }
  }
  const ranges: { from: number; to: number }[] = []
  for (const c of clusters) {
    const from = Math.max(0, Math.floor((c.start - PAD_MIN) / 60) * 60)
    const to = Math.min(1440, Math.ceil((c.end + PAD_MIN) / 60) * 60)
    const prev = ranges[ranges.length - 1]
    if (prev && from <= prev.to) prev.to = Math.max(prev.to, to)
    else ranges.push({ from, to })
  }
  return ranges
}

/** Lays out the whole day line. `nowMin` is minutes since midnight, or null to hide the marker. */
export function layoutDay(items: TimelineItem[], nowMin: number | null): DayLayout {
  const ranges = buildRanges(items)
  const segments: Segment[] = []
  const breaks: BreakMark[] = []
  let y = EDGE_PX
  ranges.forEach((r, i) => {
    if (i > 0) {
      breaks.push({ y, height: BREAK_PX })
      y += BREAK_PX
    }
    const height = (r.to - r.from) * PX_PER_MIN
    segments.push({ from: r.from, to: r.to, y, height })
    y += height
  })

  const yOf = (m: number): number => {
    for (const s of segments) {
      if (m >= s.from && m <= s.to) return s.y + (m - s.from) * PX_PER_MIN
    }
    const first = segments[0]
    const last = segments[segments.length - 1]
    if (!first || !last) return EDGE_PX
    if (m < first.from) return first.y
    if (m > last.to) return last.y + last.height
    // Inside a folded gap: the middle of the break.
    const b = breaks.find((_, i) => m > segments[i].to && m < segments[i + 1].from)
    return b ? b.y + b.height / 2 : first.y
  }

  const hours: HourMark[] = []
  for (const s of segments) {
    for (let m = s.from; m <= s.to; m += 60) hours.push({ hour: m / 60, y: yOf(m) })
  }

  const sorted = items
    .map((i) => {
      const minutes = clampMinutes(i.minutes)
      return { id: i.id, minutes, top: yOf(minutes), height: blockHeight(i.durationMin) }
    })
    .sort((a, b) => a.minutes - b.minutes || (a.id < b.id ? -1 : 1))

  const blocks: PlacedBlock[] = []
  let group: PlacedBlock[] = []
  let laneEnds: number[] = []
  const flush = () => {
    for (const p of group) p.lanes = laneEnds.length
    blocks.push(...group)
    group = []
    laneEnds = []
  }
  for (const it of sorted) {
    if (group.length > 0 && it.top >= Math.max(...laneEnds)) flush()
    let lane = laneEnds.findIndex((end) => end <= it.top)
    if (lane === -1) lane = laneEnds.length
    laneEnds[lane] = it.top + it.height
    group.push({ id: it.id, top: it.top, height: it.height, lane, lanes: 1 })
  }
  flush()

  let height = y + EDGE_PX
  for (const b of blocks) height = Math.max(height, b.top + b.height + EDGE_PX)

  let now: NowMark | null = null
  if (nowMin !== null && segments.length > 0) {
    const m = Math.min(1440, Math.max(0, nowMin))
    const clamped = m < segments[0].from || m > segments[segments.length - 1].to
    now = { y: yOf(m), clamped }
  }

  return { segments, hours, breaks, blocks, now, height }
}
