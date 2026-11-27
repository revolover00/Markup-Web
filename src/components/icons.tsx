// UI glyph icons + the tool illustrations (drawn like the iPadOS 26 palette,
// where every instrument is rendered as a little real-life pen/eraser/ruler).

import type { ToolId } from '../types'

interface IconProps {
  size?: number
  className?: string
}

const S = (size?: number) => ({ width: size ?? 20, height: size ?? 20 })

export const UndoIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8.5 4.5 4 9l4.5 4.5" />
    <path d="M4 9h9.2a6 6 0 0 1 0 12H9" />
  </svg>
)

export const RedoIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15.5 4.5 20 9l-4.5 4.5" />
    <path d="M20 9h-9.2a6 6 0 0 0 0 12H15" />
  </svg>
)

export const PlusIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
    <path d="M12 5v14M5 12h14" />
  </svg>
)

export const DotsIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="currentColor">
    <circle cx="5" cy="12" r="1.7" />
    <circle cx="12" cy="12" r="1.7" />
    <circle cx="19" cy="12" r="1.7" />
  </svg>
)

export const XIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
)

export const EyedropperIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="m14 5 5 5" />
    <path d="M17.5 3.5a2.1 2.1 0 0 1 3 3L18 9l-3-3 2.5-2.5z" fill="currentColor" stroke="none" />
    <path d="M13 8 5.5 15.5c-.6.6-1 1.4-1.2 2.3L4 21l3.2-.3c.9-.2 1.7-.6 2.3-1.2L17 12" />
  </svg>
)

export const CheckIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m4.5 12.5 5 5L20 7" />
  </svg>
)

export const ChevronLeftIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.5 5 8 12l6.5 7" />
  </svg>
)

export const ChevronRightIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.5 5 16 12l-6.5 7" />
  </svg>
)

export const ShareIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3v12" />
    <path d="m8 6.5 4-3.5 4 3.5" />
    <path d="M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7" />
  </svg>
)

export const PagesIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="8" y="3" width="13" height="16" rx="2" />
    <path d="M16 21H5.5A2.5 2.5 0 0 1 3 18.5V7" />
  </svg>
)

export const PhotoIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
    <circle cx="9" cy="10" r="1.8" />
    <path d="m3.5 17 4.5-4.5 3.5 3.5 4-4 5 5" />
  </svg>
)

export const DocIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 3h8l4 4v14a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 21V4.5A1.5 1.5 0 0 1 6.5 3z" />
    <path d="M14 3v4h4" />
    <path d="M8.5 12h7M8.5 15.5h7" />
  </svg>
)

export const TrashIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 7h16M10 4h4M7 7l1 13h8l1-13" />
    <path d="M10.5 11v5.5M13.5 11v5.5" />
  </svg>
)

export const MarkupGlyphIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 28 28" fill="none">
    <rect x="2.5" y="2.5" width="23" height="23" rx="6" stroke="currentColor" strokeWidth="2" />
    <path d="M9 19.5l1-3.4 6.7-6.7a1.6 1.6 0 0 1 2.3 0l.6.6a1.6 1.6 0 0 1 0 2.3l-6.7 6.7-3.9.5z" fill="currentColor" />
  </svg>
)

export const SignatureIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 17c2.5 0 2.5-8 5-8s2 8 4.5 8 2.5-5 4.5-5" />
    <path d="M3 21h18" />
  </svg>
)

export const LoupeIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 5 5" />
    <circle cx="11" cy="11" r="2.5" fill="currentColor" stroke="none" opacity="0.25" />
  </svg>
)

export const StickerIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 3H7a4 4 0 0 0-4 4v10a4 4 0 0 0 4 4h6l8-8V11" />
    <path d="M13 21v-4a4 4 0 0 1 4-4h4" />
    <path d="M8 9h.01M12 9h.01M8.5 13.5c1 1 4 1 5-.3" />
  </svg>
)

export const TextIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 6V4.5h14V6" />
    <path d="M12 4.5V19.5M9 19.5h6" />
  </svg>
)

export const ShapeIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="8.5" cy="8.5" r="5" />
    <rect x="10.5" y="10.5" width="10" height="10" rx="1.5" />
  </svg>
)

// ── Tool illustrations ───────────────────────────────────────────────────────

function Defs() {
  return (
    <defs>
      <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#9a9aa0" />
        <stop offset="0.5" stopColor="#e8e8ee" />
        <stop offset="1" stopColor="#8d8d94" />
      </linearGradient>
      <linearGradient id="darkbarrel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#3a3a40" />
        <stop offset="0.5" stopColor="#6d6d76" />
        <stop offset="1" stopColor="#2e2e34" />
      </linearGradient>
      <linearGradient id="wood" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#d9a961" />
        <stop offset="1" stopColor="#c48f4b" />
      </linearGradient>
      <linearGradient id="yellowpencil" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#e7b428" />
        <stop offset="0.5" stopColor="#f6d268" />
        <stop offset="1" stopColor="#d9a61e" />
      </linearGradient>
      <linearGradient id="reedbody" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8a5a33" />
        <stop offset="0.5" stopColor="#c09055" />
        <stop offset="1" stopColor="#7a4e2b" />
      </linearGradient>
    </defs>
  )
}

/** Little instrument drawing for each palette tool — tip pointing down. */
export function ToolArt({ tool, size = 30 }: { tool: ToolId; size?: number }) {
  const common = { width: size, height: size * 1.4, viewBox: '0 0 40 56', fill: 'none' } as const
  const d = <Defs />
  switch (tool) {
    case 'pen':
      return (
        <svg {...common}>
          {d}
          <path d="M20 47 16.6 40h6.8L20 47z" fill="#23232a" />
          <rect x="16.6" y="33" width="6.8" height="8" rx="1" fill="url(#metal)" />
          <rect x="14.6" y="4" width="10.8" height="30" rx="4" fill="url(#darkbarrel)" />
          <rect x="14.6" y="4" width="10.8" height="7" rx="3.4" fill="#1f1f26" />
        </svg>
      )
    case 'monoline':
      return (
        <svg {...common}>
          {d}
          <path d="M20 49.5 19 44h2l-1 5.5z" fill="#55555c" />
          <rect x="18.7" y="38" width="2.6" height="7" rx="1" fill="url(#metal)" />
          <rect x="15.5" y="6" width="9" height="33" rx="4" fill="#f1f1f4" stroke="#c9c9d0" />
          <rect x="15.5" y="6" width="9" height="6" rx="3" fill="#3f3f46" />
        </svg>
      )
    case 'marker':
      return (
        <svg {...common}>
          {d}
          <path d="M16 46h8l-1.6-6.5h-4.8L16 46z" fill="#f2c94c" />
          <rect x="13.5" y="14" width="13" height="26" rx="4" fill="#fafafa" stroke="#d2d2d8" />
          <rect x="13.5" y="27" width="13" height="4" fill="#e8b93c" opacity="0.85" />
          <rect x="13.5" y="14" width="13" height="6" rx="3" fill="#5a5a62" />
        </svg>
      )
    case 'crayon':
      return (
        <svg {...common}>
          {d}
          <path d="M20 48c-2.6-2.4-3.4-4.6-3.4-7V20h6.8v21c0 2.4-.8 4.6-3.4 7z" fill="#e2574c" />
          <rect x="16.6" y="10" width="6.8" height="11" rx="1" fill="#f0978f" />
          <path d="M16.6 12.5c1.8-1.2 5-1.2 6.8 0" stroke="#c94b41" strokeWidth="1.4" />
          <path d="M20 48c-2.6-2.4-3.4-4.6-3.4-7h6.8c0 2.4-.8 4.6-3.4 7z" fill="#c94b41" />
        </svg>
      )
    case 'watercolor':
      return (
        <svg {...common}>
          {d}
          <path d="M20 49c-3-3-4.4-6-4.4-9.5 0-2.6 1.6-4 4.4-4s4.4 1.4 4.4 4c0 3.5-1.4 6.5-4.4 9.5z" fill="#3c4250" />
          <rect x="15.8" y="27" width="8.4" height="9" rx="1" fill="url(#metal)" />
          <rect x="17" y="4" width="6" height="24" rx="2.6" fill="#404856" />
          <rect x="17" y="4" width="6" height="24" rx="2.6" fill="url(#darkbarrel)" opacity="0.35" />
        </svg>
      )
    case 'calligraphy':
      return (
        <svg {...common}>
          {d}
          <path d="M20 49.5c-1.6-2.6-2-4.2-1.6-6.3l3.2-.1c.5 2.2 0 3.8-1.6 6.4z" fill="url(#metal)" />
          <path d="M18.4 43.2 17.2 36h5.6l-1.2 7.2c-1 .5-2.2.5-3.2 0z" fill="#8f8f98" />
          <rect x="15.8" y="6" width="8.4" height="30" rx="4" fill="#31313a" />
          <rect x="15.8" y="24" width="8.4" height="2.6" fill="#c9a44a" opacity="0.9" />
        </svg>
      )
    case 'reed':
      return (
        <svg {...common}>
          {d}
          <path d="M17.2 47.5c-1.4-2.2-1.4-4 0-5.8l5.6-.1c1.5 1.9 1.5 3.8.1 5.9l-5.7 0z" fill="#caa06a" />
          <rect x="16.4" y="4" width="7.2" height="38.5" rx="3.2" fill="url(#reedbody)" />
          <path d="M16.4 12h7.2M16.4 19h7.2M16.4 26h7.2" stroke="#6d4426" strokeWidth="1.2" opacity="0.6" />
        </svg>
      )
    case 'pencil':
      return (
        <svg {...common}>
          {d}
          <path d="M20 49.5c-1.8-2.8-2.6-4.6-2.6-6.5h5.2c0 1.9-.8 3.7-2.6 6.5z" fill="#2c2c31" />
          <path d="M17.4 43c0-2 .6-3.6 2.6-6 2 2.4 2.6 4 2.6 6h-5.2z" fill="url(#wood)" />
          <rect x="16.6" y="5" width="6.8" height="32" fill="url(#yellowpencil)" />
          <path d="M16.6 5h6.8v3h-6.8z" fill="#9ec3d8" />
          <path d="M16.6 8.5h6.8M16.6 20h6.8M16.6 31h6.8" stroke="#c89a25" strokeWidth="0.9" opacity="0.7" />
        </svg>
      )
    case 'eraser':
      return (
        <svg {...common}>
          {d}
          <g transform="rotate(-18 20 28)">
            <rect x="11" y="18" width="18" height="20" rx="3" fill="#f4f4f7" stroke="#d5d5db" />
            <rect x="11" y="18" width="18" height="7" rx="3" fill="#e2665c" />
            <rect x="11" y="25" width="18" height="3" fill="#cfd3da" />
          </g>
        </svg>
      )
    case 'lasso':
      return (
        <svg {...common}>
          {d}
          <path d="M20 6c-7.2 0-12 4.6-12 11.2C8 24.4 13.4 29 20 29s12-4.6 12-11.8C32 10.6 27.2 6 20 6z" stroke="#a3714b" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M27 27.5c2.6 2.4 4 5.4 3.6 9" stroke="#a3714b" strokeWidth="3" strokeLinecap="round" />
          <path d="M30.6 36.5c-.2 1.8-.8 3.3-1.9 4.7" stroke="#8a5a33" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )
    case 'ruler':
      return (
        <svg {...common}>
          {d}
          <g transform="rotate(-40 20 28)">
            <rect x="6" y="22" width="28" height="11" rx="2" fill="url(#metal)" stroke="#9a9aa2" />
            <path d="M10 22v3.4M14 22v4.6M18 22v3.4M22 22v4.6M26 22v3.4M30 22v4.6" stroke="#75757d" strokeWidth="1.3" />
          </g>
        </svg>
      )
    default:
      return null
  }
}

// ── Shape sheet glyphs ───────────────────────────────────────────────────────

import type { ShapeKind } from '../types'

export function ShapeGlyph({ kind, size = 26 }: { kind: ShapeKind; size?: number }) {
  const common = {
    width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
    stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
  }
  switch (kind) {
    case 'line': return <svg {...common}><path d="M4 18 20 6" /></svg>
    case 'arrow': return <svg {...common}><path d="M4 19 19 5M19 5h-6M19 5v6" /></svg>
    case 'arc': return <svg {...common}><path d="M4 19c1-9 10-13 16-8" /></svg>
    case 'polyline90': return <svg {...common}><path d="M4 19h11V6h5" /></svg>
    case 'rect': return <svg {...common}><rect x="4" y="6" width="16" height="12" rx="1.5" /></svg>
    case 'ellipse': return <svg {...common}><circle cx="12" cy="12" r="8" /></svg>
    case 'triangle': return <svg {...common}><path d="M12 5 20 19H4L12 5z" /></svg>
    case 'pentagon': return <svg {...common}><path d="M12 4l7.6 5.5-2.9 9H7.3l-2.9-9L12 4z" /></svg>
    case 'star': return <svg {...common}><path d="m12 3.5 2.4 5.6 6 .5-4.6 4 1.4 5.9L12 16.3l-5.2 3.2 1.4-5.9-4.6-4 6-.5L12 3.5z" /></svg>
    case 'heart': return <svg {...common}><path d="M12 20s-8-5.3-8-10.4C4 6.4 6.4 4.5 9 5c1.3.2 2.4 1 3 2.1C12.6 6 13.7 5.2 15 5c2.6-.5 5 1.4 5 4.6C20 14.7 12 20 12 20z" /></svg>
    case 'cloud': return <svg {...common}><path d="M7 18a4 4 0 0 1-.6-7.9A5 5 0 0 1 16 8.5 4.5 4.5 0 0 1 17.5 17.6C15.5 18.3 9 18 7 18z" /></svg>
    case 'bubble': return <svg {...common}><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h-1A2.5 2.5 0 0 1 4 14.5v-8z" /></svg>
    default: return null
  }
}
