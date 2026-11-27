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
    if (text === obj.text) {
      if (close) dispatch({ type: 'SET_EDITING_TEXT', id: null })
      return
    }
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
          hist: false,
          patch: { text, w: Math.max(obj.w, m.w), h: Math.max(44, m.h) },
        })
      }}
      onBlur={() => commit(ref.current?.innerText.replace(/\n$/, '') ?? '')}
    />
  )
}

