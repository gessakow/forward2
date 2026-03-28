import { useEffect, useRef } from 'react'
import type { TaskStatus } from '../types'

const options: { value: TaskStatus; label: string; dot: string }[] = [
  { value: 'bigwin', label: 'Big Win', dot: '#E8C98A' },
  { value: 'focus', label: 'Focus', dot: '#3A5A3A' },
  { value: 'queue', label: 'Queue', dot: '#2A2A3A' },
  { value: 'none', label: 'No status', dot: '#4A4540' },
]

type Props = {
  rect: DOMRect
  current: TaskStatus
  onSelect: (s: TaskStatus) => void
  onClose: () => void
}

export function StatusDropdown({ rect, current, onSelect, onClose }: Props) {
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
      className="fixed z-[100] w-[200px] rounded border py-1 shadow-lg"
      style={{
        top,
        left,
        backgroundColor: '#1C1916',
        borderColor: '#2E2A26',
        borderWidth: 1,
        borderStyle: 'solid',
      }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs"
          style={{
            backgroundColor: o.value === current ? '#2E2A26' : 'transparent',
            color: '#E8E0D6',
            border: 'none',
            cursor: 'pointer',
          }}
          onClick={() => {
            onSelect(o.value)
            onClose()
          }}
        >
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-sm"
            style={{ backgroundColor: o.dot }}
          />
          {o.label}
        </button>
      ))}
    </div>
  )
}
