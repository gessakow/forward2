import { useEffect, useRef, useState } from 'react'
import type { Category, Domain } from '../types'

type Props = {
  domain: Domain
  rect: DOMRect
  categories: Category[]
  selectedName: string
  onSelect: (name: string) => void
  onNewCategory: (name: string) => void
  onClose: () => void
}

export function CategoryDropdown({
  domain,
  rect,
  categories,
  selectedName,
  onSelect,
  onNewCategory,
  onClose,
}: Props) {
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const filtered = categories.filter((c) => c.domain === domain)

  function submitNew() {
    const t = newName.trim()
    if (!t) return
    onNewCategory(t)
    setNewName('')
    setCreating(false)
    onClose()
  }

  const top = rect.bottom + 4
  const left = Math.min(rect.left, window.innerWidth - 220)

  return (
    <div
      ref={rootRef}
      className="fixed z-[100] max-h-64 w-[220px] overflow-y-auto rounded border py-1 shadow-lg"
      style={{
        top,
        left,
        backgroundColor: '#1C1916',
        borderColor: '#2E2A26',
        borderWidth: 1,
        borderStyle: 'solid',
      }}
    >
      {filtered.map((c) => {
        const sel = c.name === selectedName
        return (
          <button
            key={c.id}
            type="button"
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs"
            style={{
              backgroundColor: sel ? `#${c.color_hex}22` : 'transparent',
              color: sel ? `#${c.color_hex}` : '#E8E0D6',
              border: 'none',
              cursor: 'pointer',
            }}
            onClick={() => {
              onSelect(c.name)
              onClose()
            }}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: `#${c.color_hex}` }}
            />
            {c.name}
          </button>
        )
      })}
      {!creating ? (
        <button
          type="button"
          className="w-full px-3 py-2 text-left text-xs"
          style={{
            backgroundColor: 'transparent',
            color: '#B8B0A8',
            border: 'none',
            borderTopWidth: 1,
            borderTopStyle: 'solid',
            borderTopColor: '#2E2A26',
            cursor: 'pointer',
          }}
          onClick={() => setCreating(true)}
        >
          + New category
        </button>
      ) : (
        <div className="px-2 py-2" style={{ borderTopColor: '#2E2A26', borderTopWidth: 1, borderTopStyle: 'solid' }}>
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Category name"
            className="w-full rounded border px-2 py-1 text-xs outline-none"
            style={{
              backgroundColor: '#161412',
              borderColor: '#3D3830',
              color: '#E8E0D6',
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                submitNew()
              }
            }}
          />
        </div>
      )}
    </div>
  )
}
