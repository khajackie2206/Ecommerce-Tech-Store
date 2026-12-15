import type { SVGProps } from 'react'

// Logos of the chat apps. Every other icon comes from lucide-react, but lucide ships
// no brand logos (they belong to their companies), so these simplified marks stay hand-drawn,
// in the same stroke style as lucide: 24x24, currentColor, round line ends.
type IconProps = SVGProps<SVGSVGElement>

function BrandIcon({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-5"
      {...props}
    >
      {children}
    </svg>
  )
}

export const MessengerIcon = (p: IconProps) => (
  <BrandIcon {...p}>
    <path d="M12 3C7 3 3 6.7 3 11.3c0 2.6 1.3 4.9 3.3 6.4V21l3-1.7c.9.3 1.8.4 2.7.4 5 0 9-3.7 9-8.4S17 3 12 3z" />
    <path d="m7.5 13.5 3-3.2 2.2 2.2 3.8-2.7-3 3.2-2.2-2.2z" />
  </BrandIcon>
)

export const ZaloIcon = (p: IconProps) => (
  <BrandIcon {...p}>
    <path d="M12 3C7 3 3 6.6 3 11c0 2.4 1.2 4.6 3.1 6L5.5 20.5 9 18.6c.9.3 2 .4 3 .4 5 0 9-3.6 9-8s-4-8-9-8z" />
    <path d="M9 8.5h5.5L9 14h5.5" />
  </BrandIcon>
)

export const FacebookIcon = (p: IconProps) => (
  <BrandIcon {...p}>
    <rect x="3" y="3" width="18" height="18" rx="4" />
    <path d="M15.5 8H14a2 2 0 0 0-2 2v11M9.5 13.5h5" />
  </BrandIcon>
)
