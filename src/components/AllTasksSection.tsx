import { useState } from 'react'
import { StaticTaskRow, type TaskRowCallbacks } from './TaskRow'
import type { Task } from '../types'

const LS_KEY = 'forward-all-tasks-collapsed'

function readCollapsed(): boolean {
  if (typeof localStorage === 'undefined') return true
  const v = localStorage.getItem(LS_KEY)
  if (v === null) return true
  return v === '1' || v === 'true'
}

type Props = TaskRowCallbacks & {
  tasks: Task[]
}

export function AllTasksSection({ tasks, ...rowCb }: Props) {
  const [collapsed, setCollapsed] = useState(readCollapsed)

  function toggle() {
    setCollapsed((c) => {
      const next = !c
      localStorage.setItem(LS_KEY, next ? 'true' : 'false')
      return next
    })
  }

  const n = tasks.length

  return (
    <section className="pb-24">
      <div className="px-2 pt-4">
        <h2
          className="text-[10px] font-medium uppercase tracking-[0.07em]"
          style={{ color: '#4A4540' }}
        >
          All tasks
        </h2>
      </div>
      <button
        type="button"
        className="flex w-full items-center gap-1 px-2 pb-1 pt-1 text-left"
        style={{ background: 'none', border: 'none', cursor: 'pointer' }}
        onClick={toggle}
      >
        <span className="text-xs" style={{ color: '#B8B0A8' }}>
          {collapsed ? `${n} hidden ▶` : `${n} shown ▼`}
        </span>
      </button>
      {!collapsed ? (
        <ul className="list-none p-0">
          {tasks.map((t) => (
            <li key={t.id} className="list-none">
              <StaticTaskRow task={t} {...rowCb} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
