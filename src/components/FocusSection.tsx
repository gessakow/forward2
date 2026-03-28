import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { SortableTaskRow, type TaskRowCallbacks } from './TaskRow'
import type { Task } from '../types'

type Props = TaskRowCallbacks & {
  tasks: Task[]
  onReorder: (orderedIds: string[]) => void
}

export function FocusSection({ tasks, onReorder, ...rowCb }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  )
  const ids = tasks.map((t) => t.id)

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const oldIndex = tasks.findIndex((t) => t.id === active.id)
    const newIndex = tasks.findIndex((t) => t.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return
    const next = arrayMove(tasks, oldIndex, newIndex)
    onReorder(next.map((t) => t.id))
  }

  return (
    <section>
      <div className="flex items-baseline justify-between px-2 pt-4">
        <h2
          className="text-[10px] font-medium uppercase tracking-[0.07em]"
          style={{ color: '#4A4540' }}
        >
          Focus
        </h2>
        <span className="text-[10px]" style={{ color: '#4A4540' }}>
          drag to reorder
        </span>
      </div>
      {tasks.length === 0 ? (
        <p className="px-2 py-3 text-xs italic" style={{ color: '#4A4540' }}>
          No focus tasks yet — hit Plan to set your focus
        </p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            <ul className="list-none p-0">
              {tasks.map((t) => (
                <li key={t.id} className="list-none">
                  <SortableTaskRow task={t} {...rowCb} />
                </li>
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </section>
  )
}
