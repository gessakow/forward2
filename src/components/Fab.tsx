type Props = {
  onClick: () => void
  visible: boolean
}

/**
 * Lives outside `#forward-main-app` so parent overflow:hidden never clips it.
 * Outer wrapper is position:absolute (per spec); shell `#forward-shell` is position:relative.
 */
export function Fab({ onClick, visible }: Props) {
  if (!visible) return null
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 50,
      }}
    >
      <button
        type="button"
        aria-label="Add task"
        className="flex items-center justify-center shadow-lg"
        style={{
          position: 'absolute',
          right: 16,
          bottom: 16,
          width: 44,
          height: 44,
          borderRadius: '50%',
          backgroundColor: '#E8C98A',
          color: '#1A1208',
          fontSize: 26,
          lineHeight: 1,
          border: 'none',
          cursor: 'pointer',
          pointerEvents: 'auto',
        }}
        onClick={onClick}
      >
        +
      </button>
    </div>
  )
}
