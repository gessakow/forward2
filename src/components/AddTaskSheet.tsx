import { useEffect, useRef, useState } from 'react'
import type { Category, Domain, TaskStatus } from '../types'

type Props = {
  open: boolean
  onClose: () => void
  categories: Category[]
  onCreateCategory: (name: string, domain: Domain) => Promise<Category | null>
  onAddTask: (payload: {
    text: string
    domain: Domain
    project: string
    status: TaskStatus
  }) => Promise<void>
}

const domainBtnIdle = {
  backgroundColor: '#1E1C19',
  color: '#B8B0A8',
  borderColor: '#2E2A26',
  borderWidth: 1,
  borderStyle: 'solid' as const,
}

const domainBtnActive = {
  backgroundColor: '#221E12',
  color: '#E8C98A',
  borderColor: '#3D3020',
  borderWidth: 1,
  borderStyle: 'solid' as const,
}

const statusStyles: Record<
  TaskStatus,
  { bg: string; fg: string; border: string; label: string }
> = {
  none: {
    bg: '#1E1C19',
    fg: '#B8B0A8',
    border: '#2E2A26',
    label: 'No status',
  },
  focus: {
    bg: '#141E14',
    fg: '#6FCF97',
    border: '#1E3A1E',
    label: 'Focus',
  },
  queue: {
    bg: '#181820',
    fg: '#9898C8',
    border: '#2A2A3A',
    label: 'Queue',
  },
  bigwin: {
    bg: '#221E12',
    fg: '#E8C98A',
    border: '#3D3020',
    label: 'Big Win',
  },
}

export function AddTaskSheet({
  open,
  onClose,
  categories,
  onCreateCategory,
  onAddTask,
}: Props) {
  const [text, setText] = useState('')
  const [domain, setDomain] = useState<Domain | null>(null)
  const [project, setProject] = useState<string | null>(null)
  const [status, setStatus] = useState<TaskStatus>('none')
  const [newCatOpen, setNewCatOpen] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    const backdrop = backdropRef.current
    if (!panel || !backdrop) return

    const panelAnim = panel.animate(
      [
        { transform: 'translateY(100%)' },
        { transform: 'translateY(0)' },
      ],
      {
        duration: 320,
        easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
        fill: 'forwards',
      },
    )
    const backdropAnim = backdrop.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: 220, easing: 'ease-out', fill: 'forwards' },
    )

    const focusId = requestAnimationFrame(() => {
      inputRef.current?.focus()
    })

    return () => {
      cancelAnimationFrame(focusId)
      panelAnim.cancel()
      backdropAnim.cancel()
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const cats =
    domain === null ? [] : categories.filter((c) => c.domain === domain)

  const canSubmit = Boolean(text.trim() && domain && project)

  async function submit() {
    if (!canSubmit || !domain || !project) return
    await onAddTask({
      text: text.trim(),
      domain,
      project,
      status,
    })
    onClose()
  }

  async function saveNewCategory() {
    const n = newCatName.trim()
    if (!n || !domain) return
    const c = await onCreateCategory(n, domain)
    if (c) {
      setProject(c.name)
      setNewCatOpen(false)
      setNewCatName('')
    }
  }

  const showCategoryAndStatus = domain !== null

  return (
    <div
      className="fixed inset-0 z-[80] flex flex-col justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-task-sheet-title"
    >
      <button
        ref={backdropRef}
        type="button"
        aria-label="Close"
        className="absolute inset-0"
        style={{
          backgroundColor: 'rgba(0,0,0,0.45)',
          border: 'none',
          opacity: 0,
        }}
        onClick={onClose}
      />
      <div
        ref={panelRef}
        className="relative flex max-h-[85vh] flex-col rounded-t-lg border shadow-2xl"
        style={{
          backgroundColor: '#1C1916',
          borderColor: '#2E2A26',
          borderWidth: 1,
          borderStyle: 'solid',
          transform: 'translateY(100%)',
        }}
      >
        <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-4">
          <h2
            id="add-task-sheet-title"
            className="absolute h-px w-px overflow-hidden whitespace-nowrap p-0"
            style={{ clip: 'rect(0,0,0,0)', border: 0, margin: '-1px' }}
          >
            Add task
          </h2>
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Task name"
            className="mb-3 w-full rounded border px-3 py-2 text-sm outline-none"
            style={{
              backgroundColor: '#161412',
              borderColor: '#2E2A26',
              color: '#E8E0D6',
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && canSubmit) {
                e.preventDefault()
                void submit()
              }
            }}
          />

          <p
            className="mb-2 text-[10px] font-medium uppercase tracking-[0.07em]"
            style={{ color: '#4A4540' }}
          >
            Domain
          </p>
          <div className="mb-4 flex gap-2">
            {(['Work', 'Home'] as const).map((d) => (
              <button
                key={d}
                type="button"
                className="flex-1 rounded py-2 text-xs font-medium"
                style={domain === d ? domainBtnActive : domainBtnIdle}
                onClick={() => {
                  setDomain(d)
                  setProject(null)
                }}
              >
                {d}
              </button>
            ))}
          </div>

          {showCategoryAndStatus ? (
            <>
              <p
                className="mb-2 text-[10px] font-medium uppercase tracking-[0.07em]"
                style={{ color: '#4A4540' }}
              >
                Category
              </p>
              <div className="mb-4 flex flex-wrap gap-2">
                {cats.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="rounded-full border px-3 py-1 text-xs"
                    style={{
                      backgroundColor: `#${c.color_hex}18`,
                      borderColor: `#${c.border_hex}`,
                      color: `#${c.color_hex}`,
                      borderWidth: 1,
                      borderStyle: 'solid',
                      opacity: project === c.name ? 1 : 0.75,
                    }}
                    onClick={() => setProject(c.name)}
                  >
                    {c.name}
                  </button>
                ))}
                {!newCatOpen ? (
                  <button
                    type="button"
                    className="rounded-full border border-dashed px-3 py-1 text-xs"
                    style={{
                      backgroundColor: 'transparent',
                      borderColor: '#4A4540',
                      color: '#4A4540',
                      borderWidth: 1,
                      borderStyle: 'dashed',
                    }}
                    onClick={() => setNewCatOpen(true)}
                  >
                    New
                  </button>
                ) : (
                  <input
                    autoFocus
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="New category"
                    className="min-w-[120px] rounded border px-2 py-1 text-xs outline-none"
                    style={{
                      backgroundColor: '#161412',
                      borderColor: '#3D3830',
                      color: '#E8E0D6',
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        void saveNewCategory()
                      }
                    }}
                  />
                )}
              </div>

              <p
                className="mb-2 text-[10px] font-medium uppercase tracking-[0.07em]"
                style={{ color: '#4A4540' }}
              >
                Status
              </p>
              <p className="mb-2 text-[10px]" style={{ color: '#4A4540' }}>
                Optional — defaults to no status
              </p>
              <div className="flex flex-wrap gap-2">
                {(['none', 'focus', 'queue', 'bigwin'] as const).map((s) => {
                  const st = statusStyles[s]
                  const active = status === s
                  return (
                    <button
                      key={s}
                      type="button"
                      className="rounded px-3 py-1.5 text-xs font-medium"
                      style={{
                        backgroundColor: st.bg,
                        color: st.fg,
                        borderColor: st.border,
                        borderWidth: 1,
                        borderStyle: 'solid',
                        opacity: active ? 1 : 0.55,
                      }}
                      onClick={() => setStatus(s)}
                    >
                      {st.label}
                    </button>
                  )
                })}
              </div>
            </>
          ) : null}
        </div>

        <div
          className="flex shrink-0 gap-3 border-t px-4 py-3"
          style={{
            borderTopColor: '#2E2A26',
            borderTopWidth: 1,
            borderTopStyle: 'solid',
            backgroundColor: '#1C1916',
          }}
        >
          <button
            type="button"
            className="flex-1 rounded py-2.5 text-sm font-medium"
            style={{
              backgroundColor: '#1E1C19',
              color: '#A8A098',
              border: 'none',
              cursor: 'pointer',
            }}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="flex-1 rounded py-2.5 text-sm font-medium"
            style={{
              backgroundColor: '#E8C98A',
              color: '#1A1208',
              opacity: canSubmit ? 1 : 0.3,
              border: 'none',
              cursor: canSubmit ? 'pointer' : 'default',
            }}
            onClick={() => void submit()}
          >
            Add task
          </button>
        </div>
      </div>
    </div>
  )
}
