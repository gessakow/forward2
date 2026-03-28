export type TopPanel = 'plan' | 'review' | 'assist'

const navDefault = {
  backgroundColor: '#1C1916',
  color: '#7A7570',
  borderColor: '#2E2A26',
  borderWidth: 1,
  borderStyle: 'solid' as const,
}

const planActive = {
  backgroundColor: '#221E12',
  color: '#E8C98A',
  borderColor: '#3D3020',
  borderWidth: 1,
  borderStyle: 'solid' as const,
}

const reviewActive = {
  backgroundColor: '#141E14',
  color: '#6FCF97',
  borderColor: '#1E3A1E',
  borderWidth: 1,
  borderStyle: 'solid' as const,
}

const assistActive = {
  backgroundColor: '#101820',
  color: '#6A9EC8',
  borderColor: '#1A2E40',
  borderWidth: 1,
  borderStyle: 'solid' as const,
}

type Props = {
  active: TopPanel | null
  onOpen?: (panel: TopPanel) => void
}

export function TopBar({ active, onOpen }: Props) {
  return (
    <header
      className="flex shrink-0 items-center justify-between border-b px-4 py-3"
      style={{
        backgroundColor: '#1C1916',
        borderBottomColor: '#2E2A26',
        borderBottomWidth: 1,
        borderBottomStyle: 'solid',
      }}
    >
      <span className="text-base font-semibold tracking-tight" style={{ color: '#E8C98A' }}>
        Forward
      </span>
      <nav className="flex gap-2">
        <button
          type="button"
          className="rounded px-2.5 py-1 text-xs font-medium"
          style={active === 'plan' ? planActive : navDefault}
          onClick={() => onOpen?.('plan')}
        >
          ▲ Plan
        </button>
        <button
          type="button"
          className="rounded px-2.5 py-1 text-xs font-medium"
          style={active === 'review' ? reviewActive : navDefault}
          onClick={() => onOpen?.('review')}
        >
          ▼ Review
        </button>
        <button
          type="button"
          className="rounded px-2.5 py-1 text-xs font-medium"
          style={active === 'assist' ? assistActive : navDefault}
          onClick={() => onOpen?.('assist')}
        >
          ✦ Assist
        </button>
      </nav>
    </header>
  )
}
