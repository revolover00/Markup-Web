// iOS Files-style document library. Lists every saved document (sorted by
// last edit), opens one on tap, and supports create / rename / delete —
// the "basic" scope: no folders, no search, no sorting toggles.

import { useEffect, useRef, useState } from 'react'
import { DocPageIcon, FolderIcon, PlusIcon, DotsIcon, TrashIcon, ChevronRightIcon, LinkIcon } from './icons'
import { idbListDocs, idbDeleteDoc, idbRenameDoc, type DocListEntry } from '../lib/idb'

interface Props {
  onOpen: (id: string) => void
  onNew: () => void
  /** called after a delete so the app can react if it was the open document */
  onDeleted?: (id: string) => void
}

function fmtEdited(ts: number): string {
  const now = new Date()
  const d = new Date(ts)
  const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const days = Math.round((startOfDay(now) - startOfDay(d)) / 86_400_000)
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  if (days <= 0) return `Today ${time}`
  if (days === 1) return `Yesterday ${time}`
  if (days < 7) return `${d.toLocaleDateString([], { weekday: 'long' })} ${time}`
  return d.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
}

function DocMenu({ anchor, onRename, onDelete, onCopyLink, onClose }: { anchor: { x: number; y: number }; onRename: () => void; onDelete: () => void; onCopyLink: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) onClose() }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('pointerdown', close, true)
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('pointerdown', close, true); window.removeEventListener('keydown', esc) }
  }, [onClose])
  const style: React.CSSProperties = {
    top: Math.min(anchor.y, window.innerHeight - 168),
    left: Math.min(Math.max(anchor.x - 168, 12), window.innerWidth - 184),
  }
  return (
    <div ref={ref} className="library-menu glass" style={style} role="menu">
      <button className="menu-row" role="menuitem" onClick={() => { onClose(); onCopyLink() }}>
        <LinkIcon size={15} />
        <span>Copy Link</span>
      </button>
      <button className="menu-row" role="menuitem" onClick={() => { onClose(); onRename() }}>
        <span>Rename</span>
      </button>
      <button className="menu-row danger" role="menuitem" onClick={() => { onClose(); onDelete() }}>
        <TrashIcon size={15} />
        <span>Delete</span>
      </button>
    </div>
  )
}

export function Library({ onOpen, onNew, onDeleted }: Props) {
  const [docs, setDocs] = useState<DocListEntry[] | null>(null)
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null)
  const [renameId, setRenameId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const refresh = () => { void idbListDocs().then(setDocs) }
  useEffect(() => { refresh() }, [])
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const copyLink = async (d: { id: string; name: string }) => {
    const link = `${window.location.origin}${window.location.pathname}#/doc/${encodeURIComponent(d.id)}`
    try {
      await navigator.clipboard.writeText(link)
    } catch {
      // clipboard blocked — select via a prompt so the user can still copy
      window.prompt('Copy this link:', link)
    }
    setCopiedId(d.id)
    window.setTimeout(() => setCopiedId(cur => (cur === d.id ? null : cur)), 1800)
  }

  const renameTarget = renameId ? docs?.find(d => d.id === renameId) : null
  const deleteTarget = deleteId ? docs?.find(d => d.id === deleteId) : null

  const commitRename = async () => {
    if (!renameId) return
    const name = renameValue.trim()
    setBusy(true)
    if (name) await idbRenameDoc(renameId, name)
    setBusy(false)
    setRenameId(null)
    refresh()
  }

  const commitDelete = async () => {
    if (!deleteId) return
    setBusy(true)
    await idbDeleteDoc(deleteId)
    setBusy(false)
    setDeleteId(null)
    onDeleted?.(deleteId)
    refresh()
  }

  return (
    <div className="library">
      {/* large-title navigation bar, iOS style */}
      <header className="library-nav">
        <div className="library-nav-row">
          <div className="library-nav-mark" aria-hidden>
            <DocPageIcon size={17} />
          </div>
          <span className="library-nav-title">Markup</span>
          <button className="library-new solid" onClick={onNew} title="New document" aria-label="New document">
            <PlusIcon size={17} />
          </button>
        </div>
        <h1 className="library-large-title">Documents</h1>
      </header>

      <div className="library-scroll">
        {docs === null && <div className="library-loading" aria-label="Loading documents" />}

        {docs !== null && docs.length === 0 && (
          <div className="library-empty">
            <div className="library-empty-icon"><FolderIcon size={64} /></div>
            <h2>No Documents Yet</h2>
            <p>Your annotated PDFs, photos and empty canvases will live here — everything stays on this device.</p>
            <button className="library-cta" onClick={onNew}>
              <PlusIcon size={18} />
              <span>New Document</span>
            </button>
          </div>
        )}

        {docs !== null && docs.length > 0 && (
          <>
            <div className="library-card" role="list">
              {docs.map((d, i) => (
                <div key={d.id} className={'library-row' + (i > 0 ? ' sep' : '')} role="listitem">
                  <button className="library-row-main" onClick={() => onOpen(d.id)} aria-label={`Open ${d.name || 'Untitled'}`}>
                    <span className="library-doc-icon" aria-hidden><DocPageIcon size={26} /></span>
                    <span className="library-row-text">
                      <span className="library-row-name">{d.name || 'Untitled'}</span>
                      <span className="library-row-sub">
                        {d.pageCount} {d.pageCount === 1 ? 'page' : 'pages'} · Edited {fmtEdited(d.updatedAt)}
                      </span>
                    </span>
                    <ChevronRightIcon size={15} className="library-chev" />
                  </button>
                  <button
                    className="library-row-menu"
                    aria-label={`Copy link to ${d.name || 'Untitled'}`}
                    title="Copy link to this document"
                    onClick={() => void copyLink(d)}
                  >
                    <LinkIcon size={16} />
                  </button>
                  <button
                    className="library-row-menu"
                    aria-label="Document actions"
                    onClick={e => {
                      const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
                      setMenu(m => (m?.id === d.id ? null : { id: d.id, x: r.right, y: r.bottom + 6 }))
                    }}
                  >
                    <DotsIcon size={16} />
                  </button>
                </div>
              ))}
            </div>
            <div className="library-footer">{docs.length} {docs.length === 1 ? 'document' : 'documents'} · Stored on this device</div>
          </>
        )}
      </div>

      {copiedId && (
        <div className="library-toast" role="status">Link copied — opens this document in any tab</div>
      )}

      {menu && (
        <DocMenu
          anchor={menu}
          onClose={() => setMenu(null)}
          onRename={() => {
            const t = docs?.find(d => d.id === menu.id)
            setRenameValue(t?.name ?? '')
            setRenameId(menu.id)
          }}
          onDelete={() => setDeleteId(menu.id)}
          onCopyLink={() => { const t = docs?.find(d => d.id === menu.id); if (t) void copyLink(t) }}
        />
      )}

      {/* rename sheet */}
      {renameId && (
        <div className="library-sheet-backdrop" onPointerDown={() => !busy && setRenameId(null)}>
          <div className="library-sheet glass" role="dialog" aria-modal aria-label="Rename document" onPointerDown={e => e.stopPropagation()}>
            <div className="library-sheet-title">Rename Document</div>
            <input
              className="library-sheet-input"
              value={renameValue}
              autoFocus
              spellCheck={false}
              onChange={e => setRenameValue(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') void commitRename(); if (e.key === 'Escape') setRenameId(null) }}
            />
            <div className="library-sheet-actions">
              <button className="library-sheet-btn" onClick={() => setRenameId(null)} disabled={busy}>Cancel</button>
              <button className="library-sheet-btn primary" onClick={() => void commitRename()} disabled={busy || !renameValue.trim()}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* delete confirmation */}
      {deleteId && (
        <div className="library-sheet-backdrop" onPointerDown={() => !busy && setDeleteId(null)}>
          <div className="library-sheet glass" role="alertdialog" aria-modal aria-label="Delete document" onPointerDown={e => e.stopPropagation()}>
            <div className="library-sheet-title">Delete “{deleteTarget?.name || 'Untitled'}”?</div>
            <p className="library-sheet-body">This document and its annotations will be permanently removed from this device. This cannot be undone.</p>
            <div className="library-sheet-actions">
              <button className="library-sheet-btn" onClick={() => setDeleteId(null)} disabled={busy}>Cancel</button>
              <button className="library-sheet-btn destructive" onClick={() => void commitDelete()} disabled={busy}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
