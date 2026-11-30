import React, { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import type {
  DrawToolId, Doc, Elem, EraserSettings, Page, Selection, Stroke, ToolSettings,
} from '../types'
import { A4, MAX_UNDO } from '../types'
import { loadPrefs, loadSignatures } from '../lib/storage'
import { clearStrokeCache } from '../lib/render'

export type Edge = 'top' | 'bottom' | 'left' | 'right'
export type ActiveTool = DrawToolId | 'eraser' | 'lasso'

export const INITIAL_TOOL_SETTINGS: Record<DrawToolId, ToolSettings> = {
  pen: { size: 5, opacity: 1 },
  monoline: { size: 3.5, opacity: 1 },
  marker: { size: 16, opacity: 0.8 },
  pencil: { size: 4.5, opacity: 0.92 },
  reed: { size: 10, opacity: 1 },
  crayon: { size: 7, opacity: 0.9 },
  watercolor: { size: 24, opacity: 0.55 },
  calligraphy: { size: 9, opacity: 1 },
}

export function newPage(w = A4.w, h = A4.h): Page {
  return { id: `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, w, h }
}

export function freshDoc(): Doc {
  return { name: 'Untitled', pages: [newPage()], elems: [] }
}

const prefs = loadPrefs()

export interface State {
  doc: Doc
  past: Doc[]
  future: Doc[]
  activeTool: ActiveTool
  lastDrawTool: DrawToolId
  toolSettings: Record<DrawToolId, ToolSettings>
  eraser: EraserSettings
  rulerOn: boolean
  color: string
  customColor: string
  favorites: string[]
  signatures: string[]
  selection: Selection
  autoMinimize: boolean
  palettePos: { edge: Edge; offset: number }
  minimized: boolean
  currentPageId: string
  zoom: number
  editingTextId: string | null
  modal: 'stickers' | 'signatures' | null
  /** which top-level screen is showing — the iOS Files-style library or the editor */
  screen: 'library' | 'editor'
  /** id of the document currently open in the editor (idb doc:<id>) */
  currentDocId: string
  /** input type of the last stroke — drives the touch/pencil badge */
  lastInput: 'touch' | 'pen' | 'mouse' | null
  lastInputAt: number
}

const initialState: State = {
  doc: freshDoc(),
  past: [],
  future: [],
  activeTool: 'pen',
  lastDrawTool: 'pen',
  toolSettings: INITIAL_TOOL_SETTINGS,
  eraser: { mode: 'pixel', size: 26 },
  rulerOn: false,
  color: '#000000',
  customColor: '',
  favorites: [],
  signatures: loadSignatures(),
  selection: { type: 'none' },
  autoMinimize: prefs?.autoMinimize ?? false,
  palettePos: prefs?.palettePos ?? { edge: 'bottom', offset: 0 },
  minimized: prefs?.minimized ?? false,
  currentPageId: '',
  zoom: 1,
  editingTextId: null,
  modal: null,
  screen: 'library',
  currentDocId: '',
  lastInput: null,
  lastInputAt: 0,
}

export type Action =
  | { type: 'LOAD_DOC'; doc: Doc; docId?: string }
  | { type: 'SHOW_LIBRARY' }
  | { type: 'SET_LAST_INPUT'; input: 'touch' | 'pen' | 'mouse' }
  | { type: 'SET_NAME'; name: string }
  | { type: 'COMMIT_STROKE'; stroke: Stroke }
  | { type: 'ADD_OBJ'; obj: Elem }
  | { type: 'UPDATE_OBJ'; id: string; patch: Partial<Elem> | Record<string, unknown>; hist?: boolean }
  | { type: 'DELETE_ELEMS'; ids: string[] }
  | { type: 'MOVE_STROKES'; ids: string[]; dx: number; dy: number }
  | { type: 'RECOLOR_STROKES'; ids: string[]; color: string }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'SET_TOOL'; tool: ActiveTool }
  | { type: 'SET_TOOL_SETTINGS'; tool: DrawToolId; patch: Partial<ToolSettings> }
  | { type: 'SET_ERASER'; patch: Partial<EraserSettings> }
  | { type: 'TOGGLE_RULER' }
  | { type: 'SET_COLOR'; color: string }
  | { type: 'SET_CUSTOM_COLOR'; color: string }
  | { type: 'ADD_FAVORITE'; color: string }
  | { type: 'SET_SELECTION'; selection: Selection }
  | { type: 'ADD_SIGNATURE'; dataUrl: string }
  | { type: 'SET_SIGNATURES'; signatures: string[] }
  | { type: 'ADD_PAGE' }
  | { type: 'DELETE_PAGE'; id: string }
  | { type: 'IMPORT_PAGES'; pages: Page[] }
  | { type: 'SET_PAGE_BG'; pageId: string; bg?: string | Blob; w?: number; h?: number; materialize?: boolean; full?: boolean }
  | { type: 'SET_PDF_SRC'; src: Blob }
  | { type: 'SET_CURRENT_PAGE'; id: string }
  | { type: 'SET_ZOOM'; zoom: number }
  | { type: 'SET_PALETTE_POS'; pos: { edge: Edge; offset: number } }
  | { type: 'SET_MINIMIZED'; value: boolean }
  | { type: 'SET_AUTO_MINIMIZE'; value: boolean }
  | { type: 'SET_EDITING_TEXT'; id: string | null }
  | { type: 'SET_MODAL'; modal: 'stickers' | 'signatures' | null }
  | { type: 'CLEAR_PAGE' }

function withHistory(state: State, doc: Doc): State {
  return {
    ...state,
    doc,
    past: [...state.past, state.doc].slice(-MAX_UNDO),
    future: [],
  }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'LOAD_DOC': {
      clearStrokeCache()
      return {
        ...initialState,
        signatures: state.signatures,
        autoMinimize: state.autoMinimize,
        palettePos: state.palettePos,
        minimized: state.minimized,
        doc: action.doc,
        currentPageId: action.doc.pages[0]?.id ?? '',
        screen: 'editor',
        currentDocId: action.docId ?? (state.currentDocId || `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`),
      }
    }
    case 'SHOW_LIBRARY':
      return { ...state, screen: 'library' }
    case 'SET_LAST_INPUT':
      return { ...state, lastInput: action.input, lastInputAt: Date.now() }
    case 'SET_NAME':
      return { ...state, doc: { ...state.doc, name: action.name } }
    case 'COMMIT_STROKE':
      return withHistory(state, { ...state.doc, elems: [...state.doc.elems, action.stroke] })
    case 'ADD_OBJ':
      return withHistory(state, { ...state.doc, elems: [...state.doc.elems, action.obj] })
    case 'UPDATE_OBJ': {
      const next = {
        ...state.doc,
        elems: state.doc.elems.map(e => (e.id === action.id ? ({ ...e, ...action.patch } as Elem) : e)),
      }
      // in-place edits (typing inside a text box) update live without flooding
      // the undo stack; the edit session commits one entry when it finishes
      return action.hist === false ? { ...state, doc: next } : withHistory(state, next)
    }
    case 'DELETE_ELEMS':
      return withHistory(state, {
        ...state.doc,
        elems: state.doc.elems.filter(e => !action.ids.includes(e.id)),
      })
    case 'MOVE_STROKES':
      return withHistory(state, {
        ...state.doc,
        elems: state.doc.elems.map(e => {
          if (e.kind !== 'stroke' || !action.ids.includes(e.id)) return e
          const s = e as Stroke
          return { ...s, pts: s.pts.map(p => ({ ...p, x: p.x + action.dx, y: p.y + action.dy })) }
        }),
      })
    case 'RECOLOR_STROKES':
      return withHistory(state, {
        ...state.doc,
        elems: state.doc.elems.map(e => {
          if (e.kind !== 'stroke' || !action.ids.includes(e.id)) return e
          const s = e as Stroke
          return { ...s, color: action.color }
        }),
      })
    case 'UNDO': {
      if (!state.past.length) return state
      const prev = state.past[state.past.length - 1]
      return {
        ...state,
        doc: prev,
        past: state.past.slice(0, -1),
        future: [state.doc, ...state.future].slice(0, MAX_UNDO),
        selection: { type: 'none' },
      }
    }
    case 'REDO': {
      if (!state.future.length) return state
      const next = state.future[0]
      return {
        ...state,
        doc: next,
        past: [...state.past, state.doc].slice(-MAX_UNDO),
        future: state.future.slice(1),
        selection: { type: 'none' },
      }
    }
    case 'SET_TOOL': {
      const isDraw = !['eraser', 'lasso'].includes(action.tool)
      return {
        ...state,
        activeTool: action.tool,
        lastDrawTool: isDraw ? (action.tool as DrawToolId) : state.lastDrawTool,
        selection: action.tool === 'lasso' ? state.selection : { type: 'none' },
      }
    }
    case 'SET_TOOL_SETTINGS':
      return {
        ...state,
        toolSettings: {
          ...state.toolSettings,
          [action.tool]: { ...state.toolSettings[action.tool], ...action.patch },
        },
      }
    case 'SET_ERASER':
      return { ...state, eraser: { ...state.eraser, ...action.patch } }
    case 'TOGGLE_RULER':
      return { ...state, rulerOn: !state.rulerOn }
    case 'SET_COLOR':
      return { ...state, color: action.color }
    case 'SET_CUSTOM_COLOR':
      return { ...state, customColor: action.color, color: action.color }
    case 'ADD_FAVORITE':
      if (state.favorites.includes(action.color)) return state
      return { ...state, favorites: [...state.favorites, action.color] }
    case 'SET_SELECTION':
      return { ...state, selection: action.selection }
    case 'ADD_SIGNATURE':
      return { ...state, signatures: [...state.signatures, action.dataUrl].slice(-3) }
    case 'SET_SIGNATURES':
      return { ...state, signatures: action.signatures }
    case 'ADD_PAGE':
      return withHistory(state, { ...state.doc, pages: [...state.doc.pages, newPage()] })
    case 'DELETE_PAGE': {
      if (state.doc.pages.length <= 1) return state
      const pages = state.doc.pages.filter(p => p.id !== action.id)
      return withHistory(state, {
        ...state.doc,
        pages,
        elems: state.doc.elems.filter(e => e.page !== action.id),
      })
    }
    case 'SET_PAGE_BG':
      if (action.materialize) {
        // materializing a lazily-rendered PDF background — not an undoable edit
        return {
          ...state,
          doc: {
            ...state.doc,
            pages: state.doc.pages.map(p =>
              p.id === action.pageId ? { ...p, bg: action.bg ?? p.bg, bgFull: action.full === true } : p,
            ),
          },
        }
      }
      return withHistory(state, {
        ...state.doc,
        pages: state.doc.pages.map(p =>
          p.id === action.pageId
            ? { ...p, bg: action.bg, w: action.w ?? p.w, h: action.h ?? p.h }
            : p,
        ),
      })
    case 'IMPORT_PAGES':
      return withHistory(state, {
        ...state.doc,
        pages: [...state.doc.pages, ...action.pages],
      })
    case 'SET_CURRENT_PAGE':
      return { ...state, currentPageId: action.id }
    case 'SET_PDF_SRC':
      // attaching the source PDF for lazy rendering — not an undoable edit
      return { ...state, doc: { ...state.doc, pdfSrc: action.src } }
    case 'SET_ZOOM':
      return { ...state, zoom: Math.max(0.1, Math.min(8, action.zoom)) }
    case 'SET_PALETTE_POS':
      return { ...state, palettePos: action.pos }
    case 'SET_MINIMIZED':
      return { ...state, minimized: action.value }
    case 'SET_AUTO_MINIMIZE':
      return { ...state, autoMinimize: action.value }
    case 'SET_EDITING_TEXT':
      return { ...state, editingTextId: action.id, selection: action.id ? { type: 'obj', id: action.id } : state.selection }
    case 'SET_MODAL':
      return { ...state, modal: action.modal }
    case 'CLEAR_PAGE':
      return withHistory(state, {
        ...state.doc,
        elems: state.doc.elems.filter(e => e.page !== state.currentPageId),
      })
    default:
      return state
  }
}

// ── Context ──────────────────────────────────────────────────────────────────

interface Store {
  state: State
  dispatch: React.Dispatch<Action>
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const value = useMemo(() => ({ state, dispatch }), [state])
  useEffect(() => {
    // debug/testing hook
    ;(window as unknown as { __markupState?: State }).__markupState = state
  }, [state])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore outside provider')
  return store
}

// ── App-level clipboard (Cut/Copy/Duplicate of lasso selections) ─────────────

export interface Clipboard {
  strokes: Stroke[]
  objs: Elem[]
}
export let appClipboard: Clipboard | null = null
export function setClipboard(c: Clipboard | null) {
  appClipboard = c
}
