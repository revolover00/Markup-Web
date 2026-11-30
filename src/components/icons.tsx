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

// ── Files library glyphs ──
export const FolderIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 7.2C3 6 4 5 5.2 5h4.1c.7 0 1.3.3 1.8.8L12.4 8H19c1.2 0 2 .9 2 2.1v8.2c0 1.4-1 2.7-2.4 2.7H5.4C4 21 3 19.9 3 18.5V7.2z" />
  </svg>
)

export const DocPageIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 3.5h8.5L19 8v12.5c0 .8-.7 1.5-1.5 1.5h-11C5.7 22 5 21.3 5 20.5v-16C5 3.7 5.7 3 6.5 3z" transform="translate(0 .5)" />
    <path d="M13.8 3.8V8.6H18.6" />
    <path d="M8.5 13h7M8.5 16.5h7M8.5 9.5h2" />
  </svg>
)

export const TouchIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 11.5V6.2a1.6 1.6 0 0 1 3.2 0v4.6l4.9.9c1.1.3 1.8 1.4 1.5 2.5l-1.3 4.6a2.4 2.4 0 0 1-2.3 1.9h-4.5a2.4 2.4 0 0 1-1.9-.9l-2.9-3.6a1.5 1.5 0 0 1 2.1-2.1l1.3 1.2" />
  </svg>
)

export const PenTipIcon = ({ size, className }: IconProps) => (
  <svg {...S(size)} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3 8.5 10 12 15l3.5-5L12 3z" />
    <path d="M12 15v6" />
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

// ── Tool illustrations ───────────────────────────────────────────────────────
// Match the iPadOS 26 palette: real instruments standing nib-UP inside the
// capsule, white bodies with metal details, bottoms flush with the tray edge.

function Defs() {
  return (
    <defs>
      <linearGradient id="m26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#9fa0a6" />
        <stop offset="0.45" stopColor="#e9eaee" />
        <stop offset="1" stopColor="#96979d" />
      </linearGradient>
      <linearGradient id="body26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#e7e8ec" />
        <stop offset="0.35" stopColor="#ffffff" />
        <stop offset="1" stopColor="#dbdde2" />
      </linearGradient>
      <linearGradient id="reed26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8a5a33" />
        <stop offset="0.5" stopColor="#c09055" />
        <stop offset="1" stopColor="#7a4e2b" />
      </linearGradient>
      <pattern id="pencilstripes" width="5" height="5" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
        <rect width="5" height="5" fill="#f2f3f5" />
        <rect width="2.2" height="5" fill="#aeb2ba" />
      </pattern>
    </defs>
  )
}

/** Standing instrument for each palette tool — nib at the TOP, base at bottom. */
export function ToolArt({ tool, size = 34 }: { tool: ToolId; size?: number }) {
  const common = { width: size, height: size * 1.7, viewBox: '0 0 40 68', fill: 'none' } as const
  const d = <Defs />
  switch (tool) {
    // Apple-Pencil-style pen: metal cone tip, white barrel
    case 'pen':
      return (
        <svg {...common}>
          {d}
          <path d="M20 2.5 16.2 19h7.6L20 2.5z" fill="url(#m26)" />
          <path d="M20 2.5v16.5" stroke="#8f9096" strokeWidth="0.8" />
          <rect x="15.2" y="19" width="9.6" height="45" rx="4.4" fill="url(#body26)" stroke="#c9cbd2" strokeWidth="0.8" />
          <rect x="15.2" y="21.5" width="9.6" height="2.4" fill="#2e2f34" opacity="0.85" />
        </svg>
      )
    // Mono line: technical pen, fine needle tip + black bands
    case 'monoline':
      return (
        <svg {...common}>
          {d}
          <path d="M20 2 18.4 12h3.2L20 2z" fill="url(#m26)" />
          <rect x="19.1" y="2" width="1.8" height="10" fill="#5b5c63" />
          <path d="M17.6 12h4.8l1 5h-6.8l1-5z" fill="url(#m26)" />
          <rect x="16" y="17" width="8" height="47" rx="3.8" fill="url(#body26)" stroke="#c9cbd2" strokeWidth="0.8" />
          <rect x="16" y="18.6" width="8" height="2.2" fill="#26262b" />
          <rect x="16" y="24" width="8" height="2.2" fill="#26262b" />
        </svg>
      )
    // Marker / highlighter: yellow chisel + yellow band on white barrel
    case 'marker':
      return (
        <svg {...common}>
          {d}
          <path d="M16.6 2.5h6.8L21.6 12h-3.2l-1.8-9.5z" fill="#FED030" />
          <rect x="15.6" y="12" width="8.8" height="5.4" rx="1.4" fill="#FED030" />
          <rect x="15.4" y="17.4" width="9.2" height="46.6" rx="4.2" fill="url(#body26)" stroke="#c9cbd2" strokeWidth="0.8" />
          <rect x="15.4" y="19.4" width="9.2" height="5" fill="#FED030" opacity="0.9" />
        </svg>
      )
    // Reed pen (iPadOS 26): carved wooden pen
    case 'reed':
      return (
        <svg {...common}>
          {d}
          <path d="M20 2.5 16.8 14h6.4L20 2.5z" fill="#5d3a1e" />
          <path d="M17.4 8.5c1.7-1 3.5-1 5.2 0" stroke="#3f2712" strokeWidth="1" />
          <rect x="15.6" y="14" width="8.8" height="50" rx="3.6" fill="url(#reed26)" stroke="#6d4426" strokeWidth="0.8" />
          <path d="M15.6 20h8.8M15.6 26h8.8M15.6 32h8.8" stroke="#6d4426" strokeWidth="1" opacity="0.55" />
        </svg>
      )
    // Eraser: white barrel + salmon cap
    case 'eraser':
      return (
        <svg {...common}>
          {d}
          <rect x="14.6" y="2.5" width="10.8" height="13" rx="3.4" fill="#F08A78" stroke="#d87463" strokeWidth="0.7" />
          <rect x="14.2" y="15.5" width="11.6" height="48.5" rx="4.4" fill="url(#body26)" stroke="#c9cbd2" strokeWidth="0.8" />
          <rect x="14.2" y="17.8" width="11.6" height="2" fill="#cfd1d8" />
        </svg>
      )
    // Lasso: coiled rope loop with hanging tail
    case 'lasso':
      return (
        <svg {...common}>
          {d}
          <ellipse cx="20" cy="17" rx="10.5" ry="12.5" stroke="#A8794E" strokeWidth="3.6" />
          <ellipse cx="20" cy="17" rx="10.5" ry="12.5" stroke="#8a5a33" strokeWidth="1" strokeDasharray="3 5" />
          <path d="M26.5 27.5c3 4.5 4 9.5 3 14.5" stroke="#A8794E" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M29.5 42c-.4 3-1.6 5.6-3.6 8" stroke="#8a5a33" strokeWidth="3.4" strokeLinecap="round" />
        </svg>
      )
    // Ruler: vertical aluminium ruler
    case 'ruler':
      return (
        <svg {...common}>
          {d}
          <rect x="13" y="2" width="14" height="63" rx="2.4" fill="url(#body26)" stroke="#b7b9c1" strokeWidth="0.8" />
          <rect x="13.6" y="3" width="2.4" height="61" fill="url(#m26)" opacity="0.5" />
          <path d="M13 10h5M13 18h3.6M13 26h5M13 34h3.6M13 42h5M13 50h3.6M13 58h5" stroke="#7d7e86" strokeWidth="1.1" />
        </svg>
      )
    // Pencil: striped cone + white barrel (iPadOS 26 style)
    case 'pencil':
      return (
        <svg {...common}>
          {d}
          <path d="M20 2.5 15.4 20h9.2L20 2.5z" fill="url(#pencilstripes)" stroke="#9ba0a8" strokeWidth="0.7" />
          <path d="M20 2.5 18 10.5l2-2.4 2 2.4L20 2.5z" fill="#7f848d" />
          <rect x="15.4" y="20" width="9.2" height="44" rx="4.2" fill="url(#body26)" stroke="#c9cbd2" strokeWidth="0.8" />
        </svg>
      )
    // legacy tools (kept for saved documents)
    case 'crayon':
      return (
        <svg {...common}>
          {d}
          <path d="M20 2.5 16.8 12h6.4L20 2.5z" fill="#e2574c" />
          <rect x="16" y="12" width="8" height="52" rx="3.8" fill="url(#body26)" stroke="#c9cbd2" strokeWidth="0.8" />
          <rect x="16" y="14" width="8" height="6" fill="#e2574c" opacity="0.75" />
        </svg>
      )
    case 'watercolor':
      return (
        <svg {...common}>
          {d}
          <path d="M20 2.5 17 12h6L20 2.5z" fill="#3c4250" />
          <rect x="15.6" y="12" width="8.8" height="52" rx="3.8" fill="url(#body26)" stroke="#c9cbd2" strokeWidth="0.8" />
          <rect x="15.6" y="14" width="8.8" height="7" fill="#4a5468" opacity="0.7" />
        </svg>
      )
    case 'calligraphy':
      return (
        <svg {...common}>
          {d}
          <path d="M14.8 2.5 20 12l5.2-9.5-10.4 0z" fill="url(#m26)" />
          <rect x="16" y="12" width="8" height="52" rx="3.8" fill="#31313a" />
          <rect x="16" y="26" width="8" height="2.4" fill="#c9a44a" opacity="0.9" />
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
