# Markup — Web

**The complete iPad Markup experience (iPadOS 26), rebuilt for the browser.**

A pixel-faithful, fully functional re-creation of Apple's Markup tool palette and drawing engine — Liquid Glass UI, real instrument artwork, pressure-simulated strokes, shape recognition, and every annotation object type.

![stack](https://img.shields.io/badge/React_19-Vite_7-TypeScript-blue) ![engine](https://img.shields.io/badge/canvas-2D_custom_engine-orange)

## The palette (iPadOS 26)

Every tool from the system Markup palette, in the same order, with tap-to-expand weight & opacity, second-tap options, and drag-to-reposition on any screen edge:

| Tool | Behaviour |
|---|---|
| **Pen** | Pressure-thickened ink, round caps |
| **Mono line** | Constant-width clean line |
| **Marker** | Broad chisel feel, multiply blending, translucent |
| **Crayon** | Waxy coarse grain texture |
| **Watercolour** | Soft blurred bloom build-up |
| **Calligraphy** | Broad-edge nib, angle-dependent width |
| **Reed pen** *(new in iPadOS 26)* | Traditional calligraphy nib with stroke-angle presets |
| **Pencil** | Fine grain texture, tapered ends |
| **Eraser** | Pixel Eraser (scrub) + Object Eraser (whole strokes) |
| **Lasso** | Freehand selection, floating Set-Colour / Cut / Copy / Duplicate / Delete bar |
| **Ruler** | Draggable, rotatable metal ruler; straightedge snapping + clipping |

**Colours** — the exact Grid / Spectrum / Sliders popover with opacity slider, eyedropper (where supported), favourites row, current-colour chip.

**＋ Menu** — Add Sticker (sheets), Add Text, Add Signature (draw & save up to 3), Add Shape (12 kinds), Add Loupe (live magnifier).

## Drawing engine

- Draw a shape **and hold** — it snaps to a perfect line, arrow, arc, 90° polyline, square, circle, triangle, pentagon, star, heart, cloud or speech bubble — just like Markup.
- Undo/redo (120 steps), per-tool weight & opacity, auto-minimize, minimized pill on any edge.
- Multiple pages with live thumbnails, image import (per-page background), **PDF import** (every page becomes an annotatable canvas), drag-and-drop.
- Text boxes with font bar (family, size, B/I/U, alignment, colour), resize/rotate handles, selection marching ants.
- Export: **PNG** (page), **PDF** (all pages, via pdf-lib), or `.markup` file — and re-import it later.
- Autosaves to localStorage; ⌘/Ctrl+Z undo, ⌘C/⌘V/⌘X, Delete, Escape shortcuts; Ctrl+wheel zoom.

## Stack

React 19 · Vite 7 · TypeScript · perfect-freehand · pdfjs-dist · pdf-lib — zero backend, everything client-side.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```
