type Props = {
  donePlanned: number
  totalPlanned: number
}

export function DayBar({ donePlanned, totalPlanned }: Props) {
  const label = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date())

  const pct =
    totalPlanned === 0 ? 0 : Math.min(100, (donePlanned / totalPlanned) * 100)

  return (
    <div
      className="flex shrink-0 items-center justify-between border-b px-4 py-2.5"
      style={{
        backgroundColor: '#161412',
        borderBottomColor: '#2E2A26',
        borderBottomWidth: 1,
        borderBottomStyle: 'solid',
      }}
    >
      <span className="text-sm" style={{ color: '#E8E0D6' }}>
        {label}
      </span>
      <div className="flex items-center gap-2">
        <div
          className="overflow-hidden rounded-full"
          style={{
            width: 60,
            height: 3,
            backgroundColor: '#2E2A26',
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              height: 3,
              backgroundColor: '#6FCF97',
            }}
          />
        </div>
        <span className="text-xs tabular-nums" style={{ color: '#B8B0A8' }}>
          {donePlanned} of {totalPlanned} done
        </span>
      </div>
    </div>
  )
}
