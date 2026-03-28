import { useEffect, useRef } from 'react'

type Props = {
  rect: DOMRect
  onMoveToFocus: () => void
  onRemove: () => void
  onClose: () => void
}

export function QueueRowMenu({ rect, onMoveToFocus, onRemove, onClose }: Props) {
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

  const top = rect.bottom + 4
  const left = Math.min(rect.left, window.innerWidth - 200)

  return (
    <div
      ref={rootRef}
      className="fixed z-[90] min-w-[180px] overflow-hidden rounded border shadow-lg"
      style={{
        top,
        left,
        backgroundColor: '#1C1916',
        borderColor: '#2E2A26',
        borderWidth: 1,
        borderStyle: 'solid',
      }}
    >
      <button
        type="button"
        className="block w-full px-3 py-2 text-left text-xs"
        style={{
          backgroundColor: 'transparent',
          color: '#E8E0D6',
          border: 'none',
          cursor: 'pointer',
        }}
        onClick={() => {
          onMoveToFocus()
          onClose()
        }}
      >
        ↑ Move to focus
      </button>
      <button
        type="button"
        className="block w-full px-3 py-2 text-left text-xs"
        style={{
          backgroundColor: 'transparent',
          color: '#C07070',
          border: 'none',
          borderTopWidth: 1,
          borderTopStyle: 'solid',
          borderTopColor: '#2E2A26',
          cursor: 'pointer',
        }}
        onClick={() => {
          onRemove()
          onClose()
        }}
      >
        ✕ Remove from queue
      </button>
    </div>
  )
}
