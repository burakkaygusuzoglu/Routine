/**
 * Class sets for the two places the list lives: Today (normal theme tokens) and the
 * dimmer Night page. Full class names stay literal so Tailwind can see them.
 */
export type Tone = 'day' | 'night'

export interface ToneClasses {
  card: string
  text: string
  muted: string
  /** Empty tick circle border. */
  ring: string
  /** Filled tick circle. */
  fill: string
  field: string
  focus: string
  divide: string
  track: string
  bar: string
  add: string
  link: string
  chip: string
  toast: string
  toastAction: string
}

export const TONES: Record<Tone, ToneClasses> = {
  day: {
    card: 'bg-surface',
    text: 'text-text',
    muted: 'text-muted',
    ring: 'border-accent-graphic',
    fill: 'bg-accent-graphic text-bg',
    field: 'bg-raised text-text placeholder:text-muted focus:outline-accent',
    focus: 'focus-visible:outline-accent',
    divide: 'divide-line',
    track: 'bg-raised',
    bar: 'bg-accent-graphic',
    add: 'bg-accent text-on-accent',
    link: 'text-accent-ink',
    chip: 'bg-raised text-muted',
    toast: 'border-line bg-raised text-text',
    toastAction: 'text-accent-ink',
  },
  night: {
    card: 'bg-night-surface',
    text: 'text-night-text',
    muted: 'text-night-muted',
    ring: 'border-night-accent',
    fill: 'bg-night-accent text-night-bg',
    field: 'border border-night-muted/30 bg-night-bg text-night-text placeholder:text-night-muted focus:border-night-accent focus:outline-none',
    focus: 'focus-visible:outline-night-accent',
    divide: 'divide-night-muted/20',
    track: 'bg-night-bg',
    bar: 'bg-night-accent',
    add: 'bg-night-accent text-night-bg',
    link: 'text-night-accent',
    chip: 'bg-night-bg text-night-muted',
    toast: 'border-night-muted/30 bg-night-surface text-night-text',
    toastAction: 'text-night-accent',
  },
}
