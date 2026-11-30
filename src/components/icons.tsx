// UI glyph icons + the tool illustrations (drawn like the iPadOS 26 palette,
// where every instrument is rendered as a little real-life pen/eraser/ruler).

import type { ToolId, ShapeKind } from '../types'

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

export const LinkIcon = ({ size, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M10.5 13.5a4.5 4.5 0 0 0 6.36 0l3.18-3.18a4.5 4.5 0 1 0-6.36-6.36l-1.6 1.6" />
    <path d="M13.5 10.5a4.5 4.5 0 0 0-6.36 0L3.96 13.68a4.5 4.5 0 1 0 6.36 6.36l1.6-1.6" />
  </svg>
)

export const SunIcon = ({ size, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="4.2" />
    <path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M4.8 4.8l1.8 1.8M17.4 17.4l1.8 1.8M19.2 4.8l-1.8 1.8M6.6 17.4l-1.8 1.8" />
  </svg>
)

export const MoonIcon = ({ size, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M20.4 14.2A8.5 8.5 0 0 1 9.8 3.6a8.5 8.5 0 1 0 10.6 10.6z" />
  </svg>
)

export const AutoThemeIcon = ({ size, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none" opacity="0.55" />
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
// Instruments drawn as code — matched 1:1 against the real iPadOS 26 Markup
// capsule (screenshots + Apple's PKToolPicker references): soft studio
// cylinders, off-centre specular highlights, coloured tips with metal/wax/
// sable shading, and typography printed low on the barrel (A / 50).

function Defs() {
  return (
    <defs>
      {/* barrel — cylinder lit from the upper-left, bright centre-left stripe */}
      <linearGradient id="m26barrel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#a7a8ae" />
        <stop offset="0.06" stopColor="#cfcfd6" />
        <stop offset="0.17" stopColor="#ececef" />
        <stop offset="0.3" stopColor="#ffffff" />
        <stop offset="0.46" stopColor="#fbfbfc" />
        <stop offset="0.62" stopColor="#ededef" />
        <stop offset="0.78" stopColor="#cfcfd5" />
        <stop offset="0.9" stopColor="#b0b1b8" />
        <stop offset="1" stopColor="#909198" />
      </linearGradient>
      <linearGradient id="m26edge" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#7e7f86" />
        <stop offset="0.25" stopColor="#c2c2c9" />
        <stop offset="0.5" stopColor="#f2f2f4" />
        <stop offset="0.75" stopColor="#b9bac0" />
        <stop offset="1" stopColor="#6d6e75" />
      </linearGradient>
      {/* steel cone (Scribble pen) */}
      <linearGradient id="m26steel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#5f6067" />
        <stop offset="0.14" stopColor="#8e8f97" />
        <stop offset="0.32" stopColor="#d8d9de" />
        <stop offset="0.5" stopColor="#fbfbfd" />
        <stop offset="0.66" stopColor="#d2d3d8" />
        <stop offset="0.82" stopColor="#a2a3ab" />
        <stop offset="1" stopColor="#54555d" />
      </linearGradient>
      <linearGradient id="m26steelDark" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f6f6f8" />
        <stop offset="0.45" stopColor="#c6c7cd" />
        <stop offset="1" stopColor="#7f8087" />
      </linearGradient>
      {/* matte black cone (Pen) */}
      <linearGradient id="m26black" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#040405" />
        <stop offset="0.18" stopColor="#19191d" />
        <stop offset="0.36" stopColor="#3c3c43" />
        <stop offset="0.5" stopColor="#55565e" />
        <stop offset="0.64" stopColor="#2d2d33" />
        <stop offset="0.82" stopColor="#141418" />
        <stop offset="1" stopColor="#040405" />
      </linearGradient>
      <linearGradient id="m26blackSoft" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a3a41" />
        <stop offset="0.4" stopColor="#212127" />
        <stop offset="1" stopColor="#0b0b0e" />
      </linearGradient>
      {/* yellow chisel (Highlighter) */}
      <linearGradient id="m26yellow" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#b87a08" />
        <stop offset="0.16" stopColor="#e5a82c" />
        <stop offset="0.34" stopColor="#ffd84d" />
        <stop offset="0.5" stopColor="#ffee84" />
        <stop offset="0.66" stopColor="#f7c948" />
        <stop offset="0.84" stopColor="#d19a1c" />
        <stop offset="1" stopColor="#8f5f05" />
      </linearGradient>
      <linearGradient id="m26yellowFace" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffe98a" />
        <stop offset="0.55" stopColor="#f9cd46" />
        <stop offset="1" stopColor="#d3a125" />
      </linearGradient>
      {/* red crayon cone */}
      <linearGradient id="m26red" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8c2721" />
        <stop offset="0.18" stopColor="#c0453a" />
        <stop offset="0.36" stopColor="#e0655a" />
        <stop offset="0.52" stopColor="#f28d7f" />
        <stop offset="0.68" stopColor="#d5564b" />
        <stop offset="0.86" stopColor="#a3352d" />
        <stop offset="1" stopColor="#701f19" />
      </linearGradient>
      <linearGradient id="m26redFace" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f4907f" />
        <stop offset="0.5" stopColor="#d5564b" />
        <stop offset="1" stopColor="#99322a" />
      </linearGradient>
      {/* coral eraser cap */}
      <radialGradient id="m26coral" cx="0.38" cy="0.3" r="0.85">
        <stop offset="0" stopColor="#ffc4b6" />
        <stop offset="0.32" stopColor="#ffa596" />
        <stop offset="0.66" stopColor="#ef7f6f" />
        <stop offset="0.92" stopColor="#c95e50" />
        <stop offset="1" stopColor="#a04a3e" />
      </radialGradient>
      {/* blue pencil cone (iPadOS 26 Pencil) */}
      <linearGradient id="m26blue" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#123668" />
        <stop offset="0.16" stopColor="#1d50a0" />
        <stop offset="0.34" stopColor="#2f6fd0" />
        <stop offset="0.5" stopColor="#6fa4e8" />
        <stop offset="0.66" stopColor="#2a63b8" />
        <stop offset="0.85" stopColor="#173f78" />
        <stop offset="1" stopColor="#0e2744" />
      </linearGradient>
      <linearGradient id="m26blueFace" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7fb2ee" />
        <stop offset="0.55" stopColor="#2f6fd0" />
        <stop offset="1" stopColor="#173f78" />
      </linearGradient>
      {/* reed black-angled face */}
      <linearGradient id="m26reed" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#2a2a30" />
        <stop offset="0.3" stopColor="#45454d" />
        <stop offset="0.5" stopColor="#5c5c65" />
        <stop offset="0.7" stopColor="#34343b" />
        <stop offset="1" stopColor="#131317" />
      </linearGradient>
      {/* sable brush (watercolor) */}
      <linearGradient id="m26sable" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#3c2347" />
        <stop offset="0.22" stopColor="#5f3a6d" />
        <stop offset="0.42" stopColor="#8d5f9b" />
        <stop offset="0.55" stopColor="#b183bd" />
        <stop offset="0.72" stopColor="#6d4678" />
        <stop offset="0.88" stopColor="#43264e" />
        <stop offset="1" stopColor="#2a162f" />
      </linearGradient>
      {/* wood ferrule for the brush */}
      <linearGradient id="m26ferrule" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8a6f45" />
        <stop offset="0.3" stopColor="#c9ab7a" />
        <stop offset="0.5" stopColor="#e6d2a4" />
        <stop offset="0.72" stopColor="#b3935f" />
        <stop offset="1" stopColor="#6f5836" />
      </linearGradient>
      {/* lasso cone rope wrap */}
      <pattern id="m26rope" width="8.8" height="8.8" patternTransform="rotate(46)" patternUnits="userSpaceOnUse">
        <rect width="8.8" height="8.8" fill="#f6f6f8" />
        <rect width="4.6" height="8.8" fill="#b5b6bd" />
        <rect x="3.8" width="1" height="8.8" fill="#ffffff" opacity="0.95" />
      </pattern>
      {/* soft drop shadow under tips (contact with tray) */}
      <linearGradient id="m26contact" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000000" stopOpacity="0" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.28" />
      </linearGradient>
      {/* rainbow for nothing — keep stable ids */}
    </defs>
  )
}

const CX = 24 // horizontal centre of every instrument
const BARREL_W = 15.4
const BARREL_X = CX - BARREL_W / 2
const BARREL_TOP = 24.5
const BARREL_BOTTOM = 84.5

function Barrel({ children }: { children?: React.ReactNode }) {
  return (
    <>
      <rect x={BARREL_X} y={BARREL_TOP} width={BARREL_W} height={BARREL_BOTTOM - BARREL_TOP} rx="5.4"
        fill="url(#m26barrel)" stroke="#8a8b92" strokeWidth="0.55" />
      {/* specular highlight — soft stripe slightly left of centre */}
      <path d="M18.6 29.5V78.5" stroke="#ffffff" strokeWidth="2.1" opacity="0.75" strokeLinecap="round" />
      {/* right-edge ambient occlusion */}
      <path d="M29 29.5V78.5" stroke="#6f7077" strokeWidth="1.1" opacity="0.5" strokeLinecap="round" />
      {children}
    </>
  )
}
/** The bottom rounded edge of the tray sells the "standing in a capsule" look:
 *  a dark hairline at the very bottom of every barrel. */
function TrayEdge() {
  return <rect x={BARREL_X} y={BARREL_BOTTOM - 1.6} width={BARREL_W} height="1.6" fill="#3c3c42" opacity="0.35" />
}

/** Tools with photoreal instrument sprites (public/instruments/*.png) —
 *  generated to match the iPadOS 26 Markup capsule, chroma-keyed to
 *  transparency. The rest fall back to the hand-drawn SVG below. */
const SPRITE_TOOLS = new Set<ToolId>(['pen', 'monoline', 'marker', 'reed', 'eraser', 'lasso', 'ruler', 'pencil'])

/** Standing instruments, tip at TOP, base flush with the tray. viewBox 0 0 48 88. */
export function ToolArt({ tool, size = 44 }: { tool: ToolId; size?: number }) {
  const common = { width: size, height: size * (88 / 48), viewBox: '0 0 48 88', fill: 'none', xmlns: 'http://www.w3.org/2000/svg' } as const
  const d = <Defs />
  if (SPRITE_TOOLS.has(tool)) {
    return (
      <img
        src={`/instruments/${tool}.png`}
        alt=""
        draggable={false}
        style={{ height: size * (88 / 48), width: 'auto' }}
      />
    )
  }
  switch (tool) {
    // ── Scribble — steel bullet cone, white barrel, grey "A" ──
    case 'pen':
      return (
        <svg {...common}>
          {d}
          <path d="M24 3C19.6 8.4 17 14 17 20.6c0 2.8 1.2 4.4 2.4 4.4h9.2c1.2 0 2.4-1.6 2.4-4.4C31 14 28.4 8.4 24 3z" fill="url(#m26steel)" stroke="#67686f" strokeWidth="0.55" strokeLinejoin="round" />
          <path d="M24 3c-1.6 2-2.7 4.2-3.4 6.6 2.1-.9 4.7-.9 6.8 0C26.7 7.2 25.6 5 24 3z" fill="#e9e9ed" opacity="0.9" />
          <path d="M20.6 11.2c-1.3 3.4-2 7-2 10.4" stroke="#ffffff" strokeWidth="1.15" opacity="0.85" strokeLinecap="round" />
          <circle cx="24" cy="3.05" r="0.55" fill="#3f4046" />
          <Barrel>
            <TrayEdge />
          </Barrel>
          <text x="24" y="60.5" textAnchor="middle" fontFamily="-apple-system, system-ui, sans-serif" fontWeight="700" fontSize="8.8" fill="#83848c">A</text>
        </svg>
      )
    // ── Pen — matte black cone, white barrel, one thick black band ──
    case 'monoline':
      return (
        <svg {...common}>
          {d}
          <path d="M24 2.2c-4.7 5.9-7.1 11.4-7.1 18.2 0 2.5 0.9 4.1 2.3 4.1h9.6c1.4 0 2.3-1.6 2.3-4.1 0-6.8-2.4-12.3-7.1-18.2z" fill="url(#m26black)" stroke="#000002" strokeWidth="0.5" strokeLinejoin="round" />
          <path d="M21.4 9.3c-1.5 3.6-2.2 7.2-2.2 11" stroke="#6a6b73" strokeWidth="1.05" opacity="0.9" strokeLinecap="round" />
          <Barrel>
            <rect x={BARREL_X} y="45.5" width={BARREL_W} height="8.4" fill="url(#m26blackSoft)" />
            <rect x={BARREL_X} y="45.5" width={BARREL_W} height="1.05" fill="#7a7b83" opacity="0.6" />
            <rect x={BARREL_X} y="53" width={BARREL_W} height="0.9" fill="#000001" opacity="0.5" />
            <TrayEdge />
          </Barrel>
        </svg>
      )
    // ── Marker / Highlighter — flat yellow chisel, white barrel, yellow band ──
    case 'marker':
      return (
        <svg {...common}>
          {d}
          <path d="M17.3 3.4h13.4l1.8 20.4a2.4 2.4 0 0 1-2.4 2.6H17.9a2.4 2.4 0 0 1-2.4-2.6L17.3 3.4z" fill="url(#m26yellow)" stroke="#8a5e07" strokeWidth="0.55" strokeLinejoin="round" />
          <path d="M17.3 3.4h13.4l0.4 3.4H16.9l0.4-3.4z" fill="#ffdf6b" opacity="0.95" />
          <path d="M19.6 10.4v10.4" stroke="#fff7c8" strokeWidth="1.35" opacity="0.8" strokeLinecap="round" />
          <Barrel>
            <rect x={BARREL_X} y="47" width={BARREL_W} height="5.6" fill="url(#m26yellowFace)" opacity="0.95" />
            <TrayEdge />
          </Barrel>
        </svg>
      )
    // ── Reed — iPadOS 26 Kamish reed: white nib base, black angled broad edge ──
    case 'reed':
      return (
        <svg {...common}>
          {d}
          <path d="M15.6 12.3 30.4 21l-1.6 4.5H16.5l-1-3.2z" fill="url(#m26barrel)" stroke="#8a8b92" strokeWidth="0.5" strokeLinejoin="round" />
          <path d="M16.6 5.1 29.8 13l-1.1 4.6-14.4-8.1 2.3-4.4z" fill="url(#m26reed)" stroke="#050506" strokeWidth="0.6" strokeLinejoin="round" />
          <path d="M16.6 5.1l12.9 7.7-0.6 2.4-13.6-7.6 1.3-2.5z" fill="#7d7e86" opacity="0.75" />
          <path d="M19 9l7.9 4.6" stroke="#050506" strokeWidth="0.8" opacity="0.8" strokeLinecap="round" />
          <Barrel>
            <TrayEdge />
          </Barrel>
        </svg>
      )
    // ── Eraser — coral pink dome cap, white barrel, one thin coral ring ──
    case 'eraser':
      return (
        <svg {...common}>
          {d}
          <path d="M15.6 12.1a8.4 8.4 0 0 1 16.8 0v9.3H15.6v-9.3z" fill="url(#m26coral)" stroke="#8f4a3d" strokeWidth="0.55" />
          <path d="M18.2 12.4a5.6 5.6 0 0 1 3.4-5.4" stroke="#ffe3dc" strokeWidth="1.5" opacity="0.9" strokeLinecap="round" />
          <path d="M15.6 20.1h16.8" stroke="#a94f42" strokeWidth="1" opacity="0.75" />
          <Barrel>
            <rect x={BARREL_X} y="24" width={BARREL_W} height="2.2" fill="#c9553f" opacity="0.85" />
            <TrayEdge />
          </Barrel>
        </svg>
      )
    // ── Lasso — cone wrapped in diagonal rope lashing ──
    case 'lasso':
      return (
        <svg {...common}>
          {d}
          <path d="M24 2.4c-4.1 5.2-6.2 9.9-6.2 16.4 0 2.3 0.8 3.9 2 3.9h8.4c1.2 0 2-1.6 2-3.9 0-6.5-2.1-11.2-6.2-16.4z" fill="url(#m26rope)" stroke="#7d7e86" strokeWidth="0.55" strokeLinejoin="round" />
          <path d="M21.3 8.6c-1.2 2.8-1.8 5.7-1.8 8.8" stroke="#ffffff" strokeWidth="1.1" opacity="0.75" strokeLinecap="round" />
          <Barrel>
            <rect x={BARREL_X} y="50" width={BARREL_W} height="2.3" fill="#c9c9cf" opacity="0.9" />
            <TrayEdge />
          </Barrel>
        </svg>
      )
    // ── Ruler — translucent slab with metric ticks ──
    case 'ruler':
      return (
        <svg {...common}>
          {d}
          <rect x="14.6" y="1.8" width="18.8" height="84.7" rx="2.6" fill="#f6f6f9" fillOpacity="0.94" stroke="#8f9097" strokeWidth="0.65" />
          <rect x="14.6" y="1.8" width="6" height="84.7" fill="#ffffff" opacity="0.7" />
          {[9, 15.5, 22, 28.5, 35, 41.5, 48, 54.5, 61, 67.5, 74].map((y, i) => (
            <line key={i} x1="16.1" x2={i % 2 === 0 ? '27.6' : '22.4'} y1={y} y2={y}
              stroke="#3f4046" strokeWidth={i % 2 === 0 ? '1.15' : '0.8'} strokeLinecap="round" />
          ))}
          <circle cx="26.7" cy="5.6" r="0.95" fill="#8f9097" />
          <rect x="14.6" y="84" width="18.8" height="2" fill="#3c3c42" opacity="0.3" />
        </svg>
      )
    // ── Pencil — iPadOS 26: white barrel, BLUE cone, blue band, grey "50" ──
    case 'pencil':
      return (
        <svg {...common}>
          {d}
          <path d="M24 2.5C19.9 7.9 17.4 13.9 17.4 20.9c0 2.3 0.7 3.6 1.8 3.6h9.6c1.1 0 1.8-1.3 1.8-3.6 0-7-2.5-13-6.6-18.4z" fill="url(#m26blue)" stroke="#0f2c50" strokeWidth="0.5" strokeLinejoin="round" />
          <path d="M24 2.5c-1.2 1.5-2.1 3.2-2.7 5 1.8-.8 3.6-.8 5.4 0-.6-1.8-1.5-3.5-2.7-5z" fill="#a9cdf6" opacity="0.95" />
          <path d="M20.6 11.5c-1.2 3.2-1.8 6.6-1.8 10" stroke="#cfe5fb" strokeWidth="1.15" opacity="0.85" strokeLinecap="round" />
          <circle cx="24" cy="2.6" r="0.55" fill="#0f2c50" />
          <Barrel>
            <rect x={BARREL_X} y="47.5" width={BARREL_W} height="5.2" fill="url(#m26blueFace)" />
            <TrayEdge />
          </Barrel>
          <text x="24" y="64.5" textAnchor="middle" fontFamily="-apple-system, system-ui, sans-serif" fontWeight="700" fontSize="7.4" fill="#83848c" letterSpacing="0.5">50</text>
        </svg>
      )
    // ── Crayon — red wax cone, white barrel, red band ──
    case 'crayon':
      return (
        <svg {...common}>
          {d}
          <path d="M18.9 6.3a5.1 5.1 0 0 1 10.2 0l2.5 18a2.3 2.3 0 0 1-2.3 2.7H18.7a2.3 2.3 0 0 1-2.3-2.7l2.5-18z" fill="url(#m26red)" stroke="#571d16" strokeWidth="0.55" strokeLinejoin="round" />
          <path d="M21.9 6.7a2.4 2.4 0 0 1 2.1-2.2" stroke="#ffc9bd" strokeWidth="1.15" opacity="0.85" strokeLinecap="round" />
          <Barrel>
            <rect x={BARREL_X} y="48.5" width={BARREL_W} height="4.4" fill="url(#m26redFace)" />
            <TrayEdge />
          </Barrel>
        </svg>
      )
    // ── Watercolor — plum sable brush with wood-and-steel ferrule ──
    case 'watercolor':
      return (
        <svg {...common}>
          {d}
          <path d="M24 3.2c-3 5.6-4.1 10.9-2.3 16.2h4.6C28.1 14.1 27 8.8 24 3.2z" fill="url(#m26sable)" stroke="#241129" strokeWidth="0.5" strokeLinejoin="round" />
          <path d="M23.2 3.4c-0.9 3-1.3 6-1 9.1h1.6c0.3-3.1-0.1-6.1-1-9.1z" fill="#c9a3d4" opacity="0.9" />
          <path d="M19.9 19.4h8.2l2 8.7H17.9l2-8.7z" fill="url(#m26ferrule)" stroke="#4f3d22" strokeWidth="0.5" strokeLinejoin="round" />
          <Barrel>
            <circle cx="20.6" cy="66" r="1.05" fill="#b06ab8" opacity="0.85" />
            <circle cx="27.4" cy="66" r="1.05" fill="#5f93d8" opacity="0.85" />
            <TrayEdge />
          </Barrel>
        </svg>
      )
    // ── Calligraphy — broad-edge steel stub nib ──
    case 'calligraphy':
      return (
        <svg {...common}>
          {d}
          <path d="M14.6 5.4h18.8v8.9l-4.5 10.2H19.1L14.6 14.3V5.4z" fill="url(#m26edge)" stroke="#3f4046" strokeWidth="0.6" strokeLinejoin="round" />
          <path d="M14.6 5.4h18.8v3.3H14.6z" fill="#f4f4f7" opacity="0.9" />
          <path d="M18.6 17.4h10.8" stroke="#0c0c0f" strokeWidth="2.5" strokeLinecap="round" />
          <Barrel>
            <TrayEdge />
          </Barrel>
        </svg>
      )
    default:
      return null
  }
}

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
