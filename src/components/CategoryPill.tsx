import type { Category } from '../types'

type Props = {
  category: Category | null
  projectName: string
  onClick: (el: HTMLButtonElement) => void
}

export function CategoryPill({ category, projectName, onClick }: Props) {
  const ch = category?.color_hex ?? '5A5A5A'
  const bh = category?.border_hex ?? '3A3A3A'
  const bg = `#${ch}18`

  return (
    <button
      type="button"
      className="max-w-[120px] shrink-0 truncate px-2 py-0.5 text-[10px] leading-none"
      style={{
        backgroundColor: bg,
        borderColor: `#${bh}`,
        borderWidth: 1,
        borderStyle: 'solid',
        color: `#${ch}`,
        borderRadius: 20,
        cursor: 'pointer',
      }}
      onClick={(e) => {
        e.stopPropagation()
        onClick(e.currentTarget)
      }}
    >
      {projectName || '—'}
    </button>
  )
}
