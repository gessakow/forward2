import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { generateCategoryColor } from '../lib/categoryColor'
import { useAuth } from '../context/AuthContext'
import { TopBar } from './TopBar'
import { DayBar } from './DayBar'
import { FocusSection } from './FocusSection'
import { QueueSection } from './QueueSection'
import { AllTasksSection } from './AllTasksSection'
import { CategoryDropdown } from './CategoryDropdown'
import { StatusDropdown } from './StatusDropdown'
import { QueueRowMenu } from './QueueRowMenu'
import { Fab } from './Fab'
import { AddTaskSheet } from './AddTaskSheet'
import type { Category, Domain, Task, TaskStatus } from '../types'

function sortFocusTasks(tasks: Task[]): Task[] {
  const f = tasks.filter((t) => t.status === 'bigwin' || t.status === 'focus')
  return [...f].sort((a, b) => {
    const ra = a.status === 'bigwin' ? 0 : 1
    const rb = b.status === 'bigwin' ? 0 : 1
    if (ra !== rb) return ra - rb
    return a.sort_order - b.sort_order
  })
}

function sortQueueTasks(tasks: Task[]): Task[] {
  return [...tasks]
    .filter((t) => t.status === 'queue')
    .sort((a, b) => a.sort_order - b.sort_order)
}

function sortNoneTasks(tasks: Task[]): Task[] {
  return [...tasks]
    .filter((t) => t.status === 'none')
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )
}

type MainTaskViewProps = {
  /** Dev/testing: reopen onboarding and skip legacy profile backfill. */
  onTestOpenOnboarding?: () => void | Promise<void>
}

export function MainTaskView({
  onTestOpenOnboarding,
}: MainTaskViewProps = {}) {
  const { session } = useAuth()
  const uid = session!.user.id

  const [tasks, setTasks] = useState<Task[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [addOpen, setAddOpen] = useState(false)
  const [addSheetKey, setAddSheetKey] = useState(0)

  const [catMenu, setCatMenu] = useState<null | { taskId: string; rect: DOMRect }>(
    null,
  )
  const [stMenu, setStMenu] = useState<null | { taskId: string; rect: DOMRect }>(
    null,
  )
  const [queueMenu, setQueueMenu] = useState<null | {
    taskId: string
    rect: DOMRect
  }>(null)

  const load = useCallback(async () => {
    const [tRes, cRes] = await Promise.all([
      supabase.from('tasks').select('*').eq('user_id', uid),
      supabase.from('categories').select('*').eq('user_id', uid),
    ])
    if (tRes.data) setTasks(tRes.data as Task[])
    if (cRes.data) setCategories(cRes.data as Category[])
  }, [uid])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      await load()
      if (!cancelled) setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [load])

  useEffect(() => {
    const ch = supabase
      .channel(`forward-${uid}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `user_id=eq.${uid}`,
        },
        () => {
          void load()
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'categories',
          filter: `user_id=eq.${uid}`,
        },
        () => {
          void load()
        },
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(ch)
    }
  }, [uid, load])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      setCatMenu(null)
      setStMenu(null)
      setQueueMenu(null)
      if (addOpen) setAddOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [addOpen])

  const categoryForTask = useCallback(
    (t: Task) =>
      categories.find((c) => c.name === t.project && c.domain === t.domain) ??
      null,
    [categories],
  )

  const focusTasks = useMemo(() => sortFocusTasks(tasks), [tasks])
  const queueTasks = useMemo(() => sortQueueTasks(tasks), [tasks])
  const noneTasks = useMemo(() => sortNoneTasks(tasks), [tasks])

  const planned = useMemo(
    () => tasks.filter((t) => ['bigwin', 'focus', 'queue'].includes(t.status)),
    [tasks],
  )
  const donePlanned = planned.filter((t) => t.done).length
  const totalPlanned = planned.length

  const taskById = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks])
  const catMenuTask = catMenu ? taskById.get(catMenu.taskId) : null
  const stMenuTask = stMenu ? taskById.get(stMenu.taskId) : null
  const queueMenuTask = queueMenu ? taskById.get(queueMenu.taskId) : null

  async function persistOrders(orderedIds: string[]) {
    await Promise.all(
      orderedIds.map((id, i) =>
        supabase.from('tasks').update({ sort_order: i }).eq('id', id),
      ),
    )
    await load()
  }

  async function toggleDone(task: Task) {
    const nextDone = !task.done
    const patch = {
      done: nextDone,
      done_at: nextDone ? new Date().toISOString() : null,
    }
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, ...patch } : t)),
    )
    await supabase.from('tasks').update(patch).eq('id', task.id)
  }

  async function updateTaskPatch(id: string, patch: Partial<Task>) {
    await supabase.from('tasks').update(patch).eq('id', id)
    await load()
  }

  async function createCategoryNamed(name: string, domain: Domain) {
    const existingHex = categories.map((c) => c.color_hex)
    const { color_hex, border_hex } = generateCategoryColor(existingHex)
    const { data, error } = await supabase
      .from('categories')
      .insert({
        user_id: uid,
        name,
        domain,
        color_hex,
        border_hex,
      })
      .select()
      .single()
    if (error || !data) return null
    await load()
    return data as Category
  }

  async function handleNewCategoryForTask(task: Task, name: string) {
    const c = await createCategoryNamed(name, task.domain)
    if (c) await updateTaskPatch(task.id, { project: c.name })
  }

  const rowCallbacks = {
    categoryForTask,
    onToggleDone: (t: Task) => void toggleDone(t),
    onOpenCategory: (_t: Task, el: HTMLButtonElement) => {
      setStMenu(null)
      setQueueMenu(null)
      setCatMenu({ taskId: _t.id, rect: el.getBoundingClientRect() })
    },
    onOpenStatus: (_t: Task, el: HTMLButtonElement) => {
      setCatMenu(null)
      setQueueMenu(null)
      setStMenu({ taskId: _t.id, rect: el.getBoundingClientRect() })
    },
    queueTapMode: false as const,
    onQueueRowTap: (_id: string, rowEl: HTMLElement) => {
      setCatMenu(null)
      setStMenu(null)
      setQueueMenu({
        taskId: _id,
        rect: rowEl.getBoundingClientRect(),
      })
    },
  }

  const queueRowCallbacks = {
    ...rowCallbacks,
    queueTapMode: true as const,
  }

  async function moveQueueToFocus(taskId: string) {
    const focusSubset = tasks.filter(
      (t) => t.status === 'bigwin' || t.status === 'focus',
    )
    const maxSort =
      focusSubset.length === 0
        ? -1
        : Math.max(...focusSubset.map((t) => t.sort_order))
    await supabase
      .from('tasks')
      .update({ status: 'focus', sort_order: maxSort + 1 })
      .eq('id', taskId)
    await load()
  }

  async function removeFromQueue(taskId: string) {
    await supabase
      .from('tasks')
      .update({ status: 'none', sort_order: 0 })
      .eq('id', taskId)
    await load()
  }

  async function onAddTask(payload: {
    text: string
    domain: Domain
    project: string
    status: TaskStatus
  }) {
    const sameStatus = tasks.filter((t) => t.status === payload.status)
    const maxSort =
      sameStatus.length === 0
        ? -1
        : Math.max(...sameStatus.map((t) => t.sort_order))
    await supabase.from('tasks').insert({
      user_id: uid,
      text: payload.text,
      domain: payload.domain,
      project: payload.project,
      status: payload.status,
      sort_order: maxSort + 1,
      done: false,
    })
    await load()
  }

  return (
    <>
      {/* Main app container only — overflow clipping stays here; FAB is a sibling outside this div */}
      <div
        id="forward-main-app"
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
        style={{ backgroundColor: '#161412' }}
      >
        <TopBar active={null} />
        {import.meta.env.DEV && onTestOpenOnboarding ? (
          <div
            className="flex shrink-0 justify-end border-b px-3 py-1"
            style={{
              borderBottomColor: '#2E2A26',
              borderBottomWidth: 1,
              borderBottomStyle: 'solid',
              backgroundColor: '#161412',
            }}
          >
            <button
              type="button"
              className="text-[10px] font-medium uppercase tracking-wide"
              style={{
                backgroundColor: 'transparent',
                color: '#4A4540',
                border: 'none',
                cursor: 'pointer',
                textDecoration: 'underline',
                textUnderlineOffset: 2,
              }}
              onClick={() => void onTestOpenOnboarding()}
            >
              Open onboarding (test)
            </button>
          </div>
        ) : null}
        <DayBar donePlanned={donePlanned} totalPlanned={totalPlanned} />
        {loading ? (
          <p className="p-4 text-sm" style={{ color: '#4A4540' }}>
            Loading…
          </p>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <FocusSection
              tasks={focusTasks}
              onReorder={(ids) => void persistOrders(ids)}
              {...rowCallbacks}
            />
            <QueueSection
              tasks={queueTasks}
              onReorder={(ids) => void persistOrders(ids)}
              {...queueRowCallbacks}
            />
            <AllTasksSection tasks={noneTasks} {...rowCallbacks} />
          </div>
        )}
      </div>

      <Fab
        visible={!addOpen}
        onClick={() => {
          setAddSheetKey((k) => k + 1)
          setAddOpen(true)
        }}
      />

      <AddTaskSheet
        key={addSheetKey}
        open={addOpen}
        onClose={() => setAddOpen(false)}
        categories={categories}
        onCreateCategory={(name, domain) => createCategoryNamed(name, domain)}
        onAddTask={(p) => onAddTask(p)}
      />

      {catMenuTask && catMenu ? (
        <CategoryDropdown
          domain={catMenuTask.domain}
          rect={catMenu.rect}
          categories={categories}
          selectedName={catMenuTask.project}
          onSelect={(name) => void updateTaskPatch(catMenuTask.id, { project: name })}
          onNewCategory={(name) =>
            void handleNewCategoryForTask(catMenuTask, name)
          }
          onClose={() => setCatMenu(null)}
        />
      ) : null}

      {stMenuTask && stMenu ? (
        <StatusDropdown
          rect={stMenu.rect}
          current={stMenuTask.status}
          onSelect={(s) => void updateTaskPatch(stMenuTask.id, { status: s })}
          onClose={() => setStMenu(null)}
        />
      ) : null}

      {queueMenuTask && queueMenu ? (
        <QueueRowMenu
          rect={queueMenu.rect}
          onMoveToFocus={() => void moveQueueToFocus(queueMenu.taskId)}
          onRemove={() => void removeFromQueue(queueMenu.taskId)}
          onClose={() => setQueueMenu(null)}
        />
      ) : null}
    </>
  )
}
