import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useRef, type CSSProperties } from 'react'
import type { DraggableAttributes } from '@dnd-kit/core'
import { CategoryPill } from './CategoryPill'
import { DomainTag } from './DomainTag'
import type { Category, Task } from '../types'

export type TaskRowCallbacks = {
  categoryForTask: (task: Task) => Category | null
  onToggleDone: (task: Task) => void
  onOpenCategory: (task: Task, anchor: HTMLButtonElement) => void
  onOpenStatus: (task: Task, anchor: HTMLButtonElement) => void
  queueTapMode?: boolean
  onQueueRowTap?: (taskId: string, rowEl: HTMLElement) => void
}

type SyntheticListeners = Record<string, unknown> | undefined

function DragHandle({
  listeners,
  attributes,
}: {
  listeners: SyntheticListeners
  attributes: DraggableAttributes
}) {
  return (
    <div
      className="flex w-[10px] shrink-0 cursor-grab flex-col justify-center gap-[3px] opacity-0 transition-opacity group-hover:opacity-100 active:cursor-grabbing"
      onClick={(e) => e.stopPropagation()}
      {...attributes}
      {...listeners}
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          style={{ height: 1, width: '100%', backgroundColor: '#4A4540' }}
        />
      ))}
    </div>
  )
}

function TaskCheckbox({ done, onToggle }: { done: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onToggle()
      }}
      className="flex shrink-0 items-center justify-center"
      style={{
        width: 12,
        height: 12,
        borderRadius: '50%',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: done ? '#4A6030' : '#3A3530',
        backgroundColor: done ? '#253020' : 'transparent',
        padding: 0,
        cursor: 'pointer',
      }}
    >
      {done ? (
        <svg width="8" height="8" viewBox="0 0 12 12" fill="none" aria-hidden>
          <path
            d="M2 6l3 3 5-5"
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}
    </button>
  )
}

function StatusBadgeButton({
  task,
  onOpenStatus,
}: {
  task: Task
  onOpenStatus: (task: Task, el: HTMLButtonElement) => void
}) {
  if (task.status === 'none') return null
  const styles = {
    bigwin: { backgroundColor: '#E8C98A', color: '#1A1208' },
    focus: { backgroundColor: '#3A5A3A', color: '#90D090' },
    queue: { backgroundColor: '#2A2A3A', color: '#9898C8' },
  } as const
  const s = task.status as keyof typeof styles
  return (
    <button
      type="button"
      className="shrink-0 px-1.5 py-0.5 text-[10px] font-medium leading-none"
      style={{
        ...styles[s],
        borderRadius: 3,
        border: 'none',
        cursor: 'pointer',
      }}
      onClick={(e) => {
        e.stopPropagation()
        onOpenStatus(task, e.currentTarget)
      }}
    >
      {task.status === 'bigwin'
        ? 'Big Win'
        : task.status === 'focus'
          ? 'Focus'
          : 'Queue'}
    </button>
  )
}

type InnerProps = TaskRowCallbacks & {
  task: Task
  sortable: boolean
  dragStyle?: CSSProperties
  setNodeRef?: (node: HTMLElement | null) => void
  dragAttributes?: DraggableAttributes
  handleListeners?: SyntheticListeners
}

function TaskRowInner({
  task,
  sortable,
  dragStyle,
  setNodeRef,
  dragAttributes,
  handleListeners,
  categoryForTask,
  onToggleDone,
  onOpenCategory,
  onOpenStatus,
  queueTapMode,
  onQueueRowTap,
}: InnerProps) {
  const rowRef = useRef<HTMLDivElement>(null)
  const cat = categoryForTask(task)
  const isBigWin = task.status === 'bigwin'
  const textStyle: CSSProperties = task.done
    ? { color: '#3A3830', textDecoration: 'line-through' }
    : isBigWin
      ? { color: '#E8D8A0', fontWeight: 500 }
      : { color: '#B8B0A8' }

  return (
    <div
      ref={(node) => {
        rowRef.current = node
        setNodeRef?.(node)
      }}
      className="group relative flex min-w-0 items-center gap-2 border-b px-2"
      style={{
        height: 26,
        minHeight: 26,
        borderBottomColor: '#2E2A26',
        borderBottomWidth: 1,
        borderBottomStyle: 'solid',
        ...dragStyle,
      }}
      onClick={() => {
        if (queueTapMode && rowRef.current) {
          onQueueRowTap?.(task.id, rowRef.current)
        }
      }}
    >
      {sortable && dragAttributes && handleListeners !== undefined ? (
        <DragHandle listeners={handleListeners} attributes={dragAttributes} />
      ) : (
        <span className="w-[10px] shrink-0" />
      )}
      <TaskCheckbox done={task.done} onToggle={() => onToggleDone(task)} />
      <span
        className="min-w-0 flex-1 truncate text-xs leading-none"
        style={textStyle}
      >
        {task.text}
      </span>
      <DomainTag domain={task.domain} />
      <CategoryPill
        category={cat}
        projectName={task.project}
        onClick={(el) => onOpenCategory(task, el)}
      />
      <StatusBadgeButton task={task} onOpenStatus={onOpenStatus} />
    </div>
  )
}

export function StaticTaskRow(props: TaskRowCallbacks & { task: Task }) {
  return <TaskRowInner {...props} sortable={false} />
}

export function SortableTaskRow(props: TaskRowCallbacks & { task: Task }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: props.task.id })

  const dragStyle: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : undefined,
  }

  return (
    <TaskRowInner
      {...props}
      sortable
      dragAttributes={attributes}
      handleListeners={listeners}
      setNodeRef={setNodeRef}
      dragStyle={dragStyle}
    />
  )
}
