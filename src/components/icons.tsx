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
// Instruments standing nib-UP in the capsule, matching the iPadOS 26 Markup
// palette: white/silver barrels with black, steel or colour accents, bottoms
// flush with the tray edge. Drawn with layered gradients + specular highlights
// so they read as real instruments, not flat icons.

function Defs() {
  return (
    <defs>
      <linearGradient id="m26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8f9096" />
        <stop offset="0.18" stopColor="#c9cacf" />
        <stop offset="0.45" stopColor="#f4f4f6" />
        <stop offset="0.72" stopColor="#b9bac0" />
        <stop offset="1" stopColor="#84858c" />
      </linearGradient>
      <linearGradient id="body26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#c8c9cf" />
        <stop offset="0.14" stopColor="#eef0f3" />
        <stop offset="0.38" stopColor="#ffffff" />
        <stop offset="0.62" stopColor="#f6f7f9" />
        <stop offset="0.86" stopColor="#d4d5db" />
        <stop offset="1" stopColor="#a9aab2" />
      </linearGradient>
      <linearGradient id="ink26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#050507" />
        <stop offset="0.35" stopColor="#3f4046" />
        <stop offset="0.55" stopColor="#6d6e75" />
        <stop offset="0.8" stopColor="#2b2b31" />
        <stop offset="1" stopColor="#050507" />
      </linearGradient>
      <linearGradient id="nib26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#6f7078" />
        <stop offset="0.3" stopColor="#e3e4e8" />
        <stop offset="0.5" stopColor="#fbfbfd" />
        <stop offset="0.72" stopColor="#c7c8ce" />
        <stop offset="1" stopColor="#5e5f66" />
      </linearGradient>
      <linearGradient id="reed26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#472b14" />
        <stop offset="0.3" stopColor="#7d5230" />
        <stop offset="0.52" stopColor="#a97a4e" />
        <stop offset="0.72" stopColor="#6d4530" />
        <stop offset="1" stopColor="#3a2410" />
      </linearGradient>
      <linearGradient id="wood26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#c8a06b" />
        <stop offset="0.4" stopColor="#e6c896" />
        <stop offset="0.65" stopColor="#d8b982" />
        <stop offset="1" stopColor="#a8845a" />
      </linearGradient>
      <linearGradient id="wax26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#b9bcc2" />
        <stop offset="0.4" stopColor="#f2f3f6" />
        <stop offset="0.6" stopColor="#dcdde2" />
        <stop offset="1" stopColor="#a2a5ac" />
      </linearGradient>
      <linearGradient id="yellow26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#d99a12" />
        <stop offset="0.35" stopColor="#ffd94a" />
        <stop offset="0.55" stopColor="#ffef8a" />
        <stop offset="0.78" stopColor="#f5c83c" />
        <stop offset="1" stopColor="#c78a0c" />
      </linearGradient>
      <linearGradient id="coral26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#d56a5d" />
        <stop offset="0.4" stopColor="#ffab98" />
        <stop offset="0.6" stopColor="#ffa08e" />
        <stop offset="1" stopColor="#c85d50" />
      </linearGradient>
      <linearGradient id="redwax26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#b03a32" />
        <stop offset="0.4" stopColor="#e2574c" />
        <stop offset="0.6" stopColor="#ef7368" />
        <stop offset="1" stopColor="#9c332c" />
      </linearGradient>
      <linearGradient id="blue26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#1d4fa3" />
        <stop offset="0.35" stopColor="#3b82d6" />
        <stop offset="0.55" stopColor="#7db4e8" />
        <stop offset="0.8" stopColor="#2a63b8" />
        <stop offset="1" stopColor="#163a75" />
      </linearGradient>
      <linearGradient id="plum26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#4a2d52" />
        <stop offset="0.35" stopColor="#7a4f85" />
        <stop offset="0.55" stopColor="#a87bb3" />
        <stop offset="0.8" stopColor="#5d3a63" />
        <stop offset="1" stopColor="#3a243f" />
      </linearGradient>
      <linearGradient id="hatch26" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#c5c8cf" />
        <stop offset="0.45" stopColor="#ffffff" />
        <stop offset="1" stopColor="#aeb1b8" />
      </linearGradient>
      <pattern id="pencilstripes" width="6" height="6" patternTransform="rotate(38)" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="#f4f5f7" />
        <rect width="3" height="6" fill="#b9bcc4" />
      </pattern>
      <pattern id="ropestripes" width="7" height="7" patternTransform="rotate(32)" patternUnits="userSpaceOnUse">
        <rect width="7" height="7" fill="#ececef" />
        <rect width="3.4" height="7" fill="#8f9096" />
      </pattern>
    </defs>
  )
}

/** Standing instrument for each palette tool — nib at the TOP, base at bottom. */
/** Standing instrument for each palette tool — tip at the TOP, base at bottom.
 *  Redrawn to match the real iPadOS 26 Markup capsule: white barrel with a
 *  single colored band, metallic/colored tip, and the tiny grey glyph printed
 *  low on the barrel (A / dots / 50). */
export function ToolArt({ tool, size = 34 }: { tool: ToolId; size?: number }) {
  const common = { width: size, height: size * 1.62, viewBox: '0 0 44 72', fill: 'none', xmlns: 'http://www.w3.org/2000/svg' } as const
  const d = <Defs />
  // shared white barrel + soft highlight, used by every instrument
  const barrel = (
    <>
      <rect x="14.1" y="22.5" width="15.8" height="43.5" rx="6.2" fill="url(#body26)" stroke="#b9bac2" strokeWidth="0.7" />
      <path d="M17.3 30v32" stroke="#ffffff" strokeWidth="1.7" opacity="0.85" strokeLinecap="round" />
    </>
  )
  switch (tool) {
    // Pen — first tool in the iPadOS 26 capsule: sharp silver cone, white
    // barrel with the small grey "A" (fountain / scribble pen).
    case 'pen':
      return (
        <svg {...common}>
          {d}
          <path d="M22 2.6 15.4 23.5h13.2L22 2.6z" fill="url(#nib26)" stroke="#73747b" strokeWidth="0.6" strokeLinejoin="round" />
          <path d="M22 2.6 15.4 23.5h3L22 2.6z" fill="#ffffff" opacity="0.55" />
          <path d="M20 14h4" stroke="#4d4e55" strokeWidth="0.8" opacity="0.7" />
          {barrel}
          <text x="22" y="56" textAnchor="middle" fontFamily="-apple-system, system-ui, sans-serif" fontWeight="700" fontSize="9" fill="#8d8e95">A</text>
        </svg>
      )
    // Mono line — matte black sharp cone, white barrel, ONE thick black band.
    case 'monoline':
      return (
        <svg {...common}>
          {d}
          <path d="M22 2.4 15.2 23.5h13.6L22 2.4z" fill="url(#ink26)" />
          <path d="M22 2.4 15.2 23.5h3.4L22 2.4z" fill="#54555c" opacity="0.65" />
          <circle cx="22" cy="4.6" r="0.85" fill="#050507" />
          {barrel}
          <rect x="14.1" y="44" width="15.8" height="4.6" fill="url(#ink26)" />
        </svg>
      )
    // Marker — yellow flat chisel tip, white barrel, yellow band, two grey dots.
    case 'marker':
      return (
        <svg {...common}>
          {d}
          <path d="M16.6 3.2h10.8l2.4 20.3H14.2L16.6 3.2z" fill="url(#yellow26)" stroke="#c9a227" strokeWidth="0.6" strokeLinejoin="round" />
          <path d="M16.6 3.2h10.8l0.6 4.6H16l0.6-4.6z" fill="#ffdf6b" opacity="0.9" />
          {barrel}
          <rect x="14.1" y="40" width="15.8" height="6" fill="url(#yellow26)" />
          <circle cx="20.1" cy="56.4" r="0.75" fill="#8d8e95" />
          <circle cx="23.9" cy="56.4" r="0.75" fill="#8d8e95" />
        </svg>
      )
    // Reed — NEW in iPadOS 26: white nib base, black ANGLED (broad-edge)
    // face — the Kamish reed pen. Layered slabs keep it connected to the barrel.
    case 'reed':
      return (
        <svg {...common}>
          {d}
          <path d="M11.8 8.9 30.2 18.9 28.6 23.6 13.4 23.6z" fill="url(#body26)" stroke="#b9bac2" strokeWidth="0.6" strokeLinejoin="round" />
          <path d="M13.4 5 28.9 13.6 27.5 17.9 12 9.3z" fill="url(#ink26)" stroke="#333339" strokeWidth="0.7" strokeLinejoin="round" />
          <path d="M13.4 5 28.9 13.6 28.2 15.4 12.7 6.8z" fill="#5a5b62" opacity="0.85" />
          <path d="M17.4 10 24.2 13.9" stroke="#101014" strokeWidth="0.9" opacity="0.8" strokeLinecap="round" />
          {barrel}
        </svg>
      )
    // Eraser — coral rounded cap, plain white barrel (iPadOS 26 look).
    case 'eraser':
      return (
        <svg {...common}>
          {d}
          <path d="M15.9 8.4a6.1 6.1 0 0 1 12.2 0V24.6H15.9V8.4z" fill="url(#coral26)" stroke="#c26a5a" strokeWidth="0.7" />
          <path d="M15.9 15.4h12.2" stroke="#b05748" strokeWidth="0.9" opacity="0.75" />
          {barrel}
        </svg>
      )
    // Lasso — white barrel, conical tip wrapped in diagonal rope hatching.
    case 'lasso':
      return (
        <svg {...common}>
          {d}
          <path d="M22 2.6 14.6 23.5h14.8L22 2.6z" fill="url(#ropestripes)" stroke="#8f9096" strokeWidth="0.6" strokeLinejoin="round" />
          <path d="M22 2.6 14.6 23.5h3.4L22 2.6z" fill="#ffffff" opacity="0.5" />
          {barrel}
          <rect x="14.1" y="46" width="15.8" height="2.6" fill="#d7d8dd" opacity="0.9" />
        </svg>
      )
    // Ruler — white translucent slab, grey ticks down the left edge.
    case 'ruler':
      return (
        <svg {...common}>
          {d}
          <rect x="15.2" y="2.5" width="13.6" height="66.5" rx="2.4" fill="#f4f4f7" fillOpacity="0.96" stroke="#a8a9b0" strokeWidth="0.7" />
          <rect x="15.2" y="2.5" width="4.2" height="66.5" fill="#ffffff" opacity="0.65" />
          {[8, 14, 20, 26, 33.5, 40, 46, 52, 59.5].map((y, i) => (
            <line key={i} x1="16.2" x2={i % 2 === 0 ? '24.5' : '21'} y1={y} y2={y} stroke="#55565e" strokeWidth={i % 2 === 0 ? '1.15' : '0.85'} />
          ))}
          <circle cx="25.6" cy="6" r="0.8" fill="#a8a9b0" />
        </svg>
      )
    // Pencil — traditional graphite pencil: white barrel, blue band, blue
    // sharp cone and the tiny grey "50" (the iPadOS 26 Pencil tool).
    case 'pencil':
      return (
        <svg {...common}>
          {d}
          <path d="M22 2.4 15.3 23.5h13.4L22 2.4z" fill="url(#blue26)" stroke="#1f5fc4" strokeWidth="0.6" strokeLinejoin="round" />
          <path d="M22 2.4 15.3 23.5h3.1L22 2.4z" fill="#8fbef5" opacity="0.7" />
          {barrel}
          <rect x="14.1" y="42.5" width="15.8" height="4.6" fill="url(#blue26)" />
          <text x="22" y="58.6" textAnchor="middle" fontFamily="-apple-system, system-ui, sans-serif" fontWeight="700" fontSize="7" fill="#8d8e95">50</text>
        </svg>
      )
    // Crayon — white candle body, red wax cone tip and a red band.
    case 'crayon':
      return (
        <svg {...common}>
          {d}
          <path d="M18.2 5.6a3.9 3.9 0 0 1 7.6 0l2.2 17.9H16L18.2 5.6z" fill="url(#redwax26)" stroke="#8f2f28" strokeWidth="0.6" strokeLinejoin="round" />
          <path d="M20.9 5.8a1.5 1.5 0 0 1 2.3 0" stroke="#f2a196" strokeWidth="1.1" opacity="0.85" />
          {barrel}
          <rect x="14.1" y="44.5" width="15.8" height="4.6" fill="url(#redwax26)" />
        </svg>
      )
    // Watercolor — white brush, splayed sable tip tinted plum + pigment dots.
    case 'watercolor':
      return (
        <svg {...common}>
          {d}
          <path d="M22 2.8c-2.6 4.6-3.6 9-2.1 13.5h4.2C25.6 12 24.6 7.4 22 2.8z" fill="url(#plum26)" stroke="#5d3a63" strokeWidth="0.6" strokeLinejoin="round" />
          <path d="M22 2.8c-0.9 2.4-1.3 4.6-1 6.9h2c0.3-2.3-0.1-4.5-1-6.9z" fill="#8a5a92" opacity="0.9" />
          <path d="M19.4 16.3h5.2l1.6 8.4H17.8l1.6-8.4z" fill="url(#wood26)" stroke="#a8845a" strokeWidth="0.5" strokeLinejoin="round" />
          {barrel}
          <circle cx="19.4" cy="56" r="1" fill="#b06ab8" opacity="0.85" />
          <circle cx="24.6" cy="56" r="1" fill="#6a9bd8" opacity="0.85" />
        </svg>
      )
    // Calligraphy — broad-edge stub nib (flat cut), ink-dark, no band.
    case 'calligraphy':
      return (
        <svg {...common}>
          {d}
          <path d="M13.4 5.5h17.2v9.5l-4.2 10H17.6l-4.2-10V5.5z" fill="url(#m26)" stroke="#585960" strokeWidth="0.7" strokeLinejoin="round" />
          <path d="M13.4 5.5h17.2v3.4H13.4z" fill="#e8e8ec" opacity="0.75" />
          <path d="M17.9 17.2h8.2" stroke="#333339" strokeWidth="2.4" />
          {barrel}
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
