import { useEffect, useRef, useState } from 'react'
import { useStore } from '../state/store'
import type { TextObj } from '../types'
import { textMetrics } from '../lib/render'
import { TrashIcon, CheckIcon } from './icons'
import { ColorPopover } from './ColorPopover'

export const FONTS: Array<{ label: string; value: string }> = [
  { label: 'SF Pro', value: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Courier New', value: '"Courier New", monospace' },
  { label: 'Verdana', value: 'Verdana, sans-serif' },
]

/** In-place editable text box, positioned over the page canvas. */
export function TextEditor({ obj, zoom }: { obj: TextObj; zoom: number }) {
  const { dispatch } = useStore()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.innerText = obj.text
    el.focus()
    // caret at end
    const sel = window.getSelection()
    const range = document.createRange()
    range.selectNodeContents(el)
    range.collapse(false)
    sel?.removeAllRanges()
    sel?.addRange(range)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [obj.id])

  const commit = (text: string, close?: boolean) => {
    const m = textMetrics({ ...obj, text })
    dispatch({
      type: 'UPDATE_OBJ',
      id: obj.id,
      patch: { text, w: Math.max(obj.w, m.w), h: Math.max(44, m.h) },
    })
    if (close) dispatch({ type: 'SET_EDITING_TEXT', id: null })
  }

  return (
    <div
      className="obj-editor"
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      ref={ref}
      style={{
        left: obj.x * zoom,
        top: obj.y * zoom,
        width: Math.max(obj.w, 60) * zoom,
        height: obj.h * zoom,
        fontSize: obj.fontSize * zoom,
        lineHeight: 1.32,
        fontFamily: obj.font,
        color: obj.color,
        textAlign: obj.align,
        fontWeight: obj.bold ? 700 : 400,
        fontStyle: obj.italic ? 'italic' : 'normal',
        textDecoration: obj.underline ? 'underline' : 'none',
      }}
      onInput={e => {
        const text = (e.target as HTMLElement).innerText.replace(/\n$/, '')
        const m = textMetrics({ ...obj, text })
        dispatch({
          type: 'UPDATE_OBJ',
          id: obj.id,
          patch: { text, w: Math.max(obj.w, m.w), h: Math.max(44, m.h) },
        })
      }}
      onBlur={() => commit(ref.current?.innerText.replace(/\n$/, '') ?? '')}
    />
  )
}

/** Font formatting bar — docks above the palette while a text box is edited. */
export function FontBar() {
  const { state, dispatch } = useStore()
  const obj = state.doc.elems.find(e => e.id === state.editingTextId) as TextObj | undefined
  const [colorOpen, setColorOpen] = useState(false)
  if (!obj) return null

  const patch = (p: Partial<TextObj>) => dispatch({ type: 'UPDATE_OBJ', id: obj.id, patch: p as never })

  return (
    <div className="fontbar">
      <select
        className="fontbar-font"
        value={obj.font}
        onChange={e => patch({ font: e.target.value })}
      >
        {FONTS.map(f => (
          <option key={f.label} value={f.value}>{f.label}</option>
        ))}
      </select>
      <button className="fontbar-btn" onClick={() => patch({ fontSize: Math.max(8, obj.fontSize - 6) })}>−</button>
      <span className="fontbar-size">{Math.round(obj.fontSize)}</span>
      <button className="fontbar-btn" onClick={() => patch({ fontSize: Math.min(300, obj.fontSize + 6) })}>+</button>
      <span className="fontbar-sep" />
      <button className={'fontbar-btn' + (obj.bold ? ' on' : '')} onClick={() => patch({ bold: !obj.bold })}><b>B</b></button>
      <button className={'fontbar-btn' + (obj.italic ? ' on' : '')} onClick={() => patch({ italic: !obj.italic })}><i>I</i></button>
      <button className={'fontbar-btn' + (obj.underline ? ' on' : '')} onClick={() => patch({ underline: !obj.underline })}><u>U</u></button>
      <button
        className="fontbar-btn"
        title="Alignment"
        onClick={() => patch({ align: obj.align === 'left' ? 'center' : obj.align === 'center' ? 'right' : 'left' })}
      >
        {obj.align === 'left' ? '⇤' : obj.align === 'center' ? '↔' : '⇥'}
      </button>
      <span className="fontbar-sep" />
      <span style={{ position: 'relative', display: 'inline-flex' }}>
        <button className="fontbar-btn color" onClick={() => setColorOpen(v => !v)} title="Text colour">
          <span className="color-dot" style={{ background: obj.color }} />
        </button>
        {colorOpen && <ColorPopover target="text" onClose={() => setColorOpen(false)} />}
      </span>
      <span className="fontbar-sep" />
      <button
        className="fontbar-btn danger"
        title="Delete text box"
        onClick={() => {
          dispatch({ type: 'DELETE_ELEMS', ids: [obj.id] })
          dispatch({ type: 'SET_EDITING_TEXT', id: null })
        }}
      >
        <TrashIcon size={14} />
      </button>
      <button className="fontbar-btn done" title="Done" onClick={() => dispatch({ type: 'SET_EDITING_TEXT', id: null })}>
        <CheckIcon size={15} />
      </button>
    </div>
  )
}

import type { ColorTarget } from './ColorPopover'

function ColorPopoverBridge(props: { target: ColorTarget; ids: string[]; onClose: () => void }) {
  void props.ids
  return <ColorPopover target={props.target} onClose={props.onClose} />
}
