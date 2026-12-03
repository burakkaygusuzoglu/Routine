import type { SVGProps } from 'react'

function Stroke(p: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...p}
    />
  )
}

export const PlusIcon = (p: SVGProps<SVGSVGElement>) => (
  <Stroke strokeWidth={2.4} {...p}>
    <path d="M12 5v14M5 12h14" />
  </Stroke>
)

export const TrashIcon = (p: SVGProps<SVGSVGElement>) => (
  <Stroke {...p}>
    <path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 12h9.4l.8-12M10 11v5M14 11v5" />
  </Stroke>
)

export const ChevronIcon = (p: SVGProps<SVGSVGElement>) => (
  <Stroke width={18} height={18} {...p}>
    <path d="M6 9l6 6 6-6" />
  </Stroke>
)
