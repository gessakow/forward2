import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { generateCategoryColor } from '../../lib/categoryColor'
import {
  parseBrainDumpWithClaude,
  type ParsedDraft,
} from '../../lib/brainDumpParser'
import { CategoryDropdown } from '../CategoryDropdown'
import { CategoryPill } from '../CategoryPill'
import { DomainTag } from '../DomainTag'
import type { Category, Domain } from '../../types'

type Step = 'welcome' | 'dump' | 'parsing' | 'review' | 'saving'

type Props = {
  userId: string
  onComplete: () => void
}

function BotAvatar() {
  return (
    <div
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
      style={{ backgroundColor: '#E8C98A', color: '#1A1208' }}
    >
      F
    </div>
  )
}

function DomainPickerMenu({
  rect,
  current,
  onPick,
  onClose,
}: {
  rect: DOMRect
  current: Domain
  onPick: (d: Domain) => void
  onClose: () => void
}) {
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
  const left = Math.min(rect.left, window.innerWidth - 160)

  const rowStyle = (active: boolean) => ({
    backgroundColor: active ? '#221E12' : '#1E1C19',
    color: active ? '#E8C98A' : '#B8B0A8',
    borderColor: active ? '#3D3020' : '#2E2A26',
    borderWidth: 1,
    borderStyle: 'solid' as const,
  })

  return (
    <div
      ref={rootRef}
      className="fixed z-[100] w-[140px] overflow-hidden rounded border py-1 shadow-lg"
      style={{
        top,
        left,
        backgroundColor: '#1C1916',
        borderColor: '#2E2A26',
        borderWidth: 1,
        borderStyle: 'solid',
      }}
    >
      {(['Work', 'Home'] as const).map((d) => (
        <button
          key={d}
          type="button"
          className="block w-full px-3 py-2 text-left text-xs font-medium"
          style={{
            ...rowStyle(current === d),
            border: 'none',
            borderBottomWidth: 1,
            borderBottomStyle: 'solid',
            borderBottomColor: '#2E2A26',
            cursor: 'pointer',
          }}
          onClick={() => {
            onPick(d)
            onClose()
          }}
        >
          {d}
        </button>
      ))}
    </div>
  )
}

async function ensureCategoriesForDrafts(
  userId: string,
  drafts: ParsedDraft[],
): Promise<void> {
  const { data: existingRows } = await supabase
    .from('categories')
    .select('name,domain,color_hex')
    .eq('user_id', userId)

  const existing = (existingRows ?? []) as Pick<
    Category,
    'name' | 'domain' | 'color_hex'
  >[]
  const key = (d: Domain, p: string) => `${d}:${p}`
  const have = new Set(existing.map((c) => key(c.domain, c.name)))
  const needed = new Map<string, ParsedDraft>()
  for (const d of drafts) {
    const k = key(d.domain, d.project)
    if (!have.has(k)) needed.set(k, d)
  }

  let hexList = existing.map((c) => c.color_hex)
  for (const d of needed.values()) {
    const colors = generateCategoryColor(hexList)
    hexList = [...hexList, colors.color_hex]
    const { error } = await supabase.from('categories').insert({
      user_id: userId,
      name: d.project,
      domain: d.domain,
      color_hex: colors.color_hex,
      border_hex: colors.border_hex,
    })
    if (error && error.code !== '23505') throw error
    have.add(key(d.domain, d.project))
  }
}

export function OnboardingBrainDump({ userId, onComplete }: Props) {
  const [step, setStep] = useState<Step>('welcome')
  const [dumpText, setDumpText] = useState('')
  const [drafts, setDrafts] = useState<ParsedDraft[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [parseError, setParseError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [domainMenu, setDomainMenu] = useState<null | {
    index: number
    rect: DOMRect
  }>(null)
  const [categoryMenu, setCategoryMenu] = useState<null | {
    index: number
    rect: DOMRect
  }>(null)

  const loadCategories = useCallback(async () => {
    const { data } = await supabase
      .from('categories')
      .select('*')
      .eq('user_id', userId)
    if (data) setCategories(data as Category[])
  }, [userId])

  useEffect(() => {
    if (step !== 'review') return
    void loadCategories()
  }, [step, loadCategories])

  const categoryForDraft = useCallback(
    (d: ParsedDraft) =>
      categories.find((c) => c.name === d.project && c.domain === d.domain) ??
      null,
    [categories],
  )

  function updateDraft(index: number, patch: Partial<ParsedDraft>) {
    setDrafts((prev) =>
      prev.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    )
  }

  async function runParse() {
    const t = dumpText.trim()
    if (!t) return
    setParseError(null)
    setStep('parsing')
    try {
      const next = await parseBrainDumpWithClaude(t)
      setDrafts(next)
      await ensureCategoriesForDrafts(userId, next)
      await loadCategories()
      setStep('review')
    } catch (e) {
      setParseError(e instanceof Error ? e.message : 'Something went wrong')
      setStep('dump')
    }
  }

  async function confirmSave() {
    setSaveError(null)
    setStep('saving')
    try {
      await ensureCategoriesForDrafts(userId, drafts)
      const rows = drafts.map((d, i) => ({
        user_id: userId,
        text: d.text,
        domain: d.domain,
        project: d.project,
        status: 'none' as const,
        sort_order: i,
        done: false,
      }))
      const { error: taskErr } = await supabase.from('tasks').insert(rows)
      if (taskErr) throw taskErr

      const { error: profErr } = await supabase.from('profiles').upsert(
        {
          user_id: userId,
          onboarding_completed_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      )
      if (profErr) throw profErr

      onComplete()
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Save failed')
      setStep('review')
    }
  }

  async function createCategory(name: string, domain: Domain, rowIndex: number) {
    const colors = generateCategoryColor(categories.map((c) => c.color_hex))
    const { data, error } = await supabase
      .from('categories')
      .insert({
        user_id: userId,
        name,
        domain,
        color_hex: colors.color_hex,
        border_hex: colors.border_hex,
      })
      .select()
      .single()
    if (error) {
      if (error.code === '23505') {
        await loadCategories()
        updateDraft(rowIndex, { project: name, domain })
      }
      return
    }
    if (!data) return
    setCategories((c) => [...c, data as Category])
    updateDraft(rowIndex, { project: name, domain })
  }

  return (
    <div
      className="flex min-h-0 flex-1 flex-col"
      style={{ backgroundColor: '#161412' }}
    >
      <header
        className="shrink-0 border-b px-4 py-3"
        style={{
          backgroundColor: '#1C1916',
          borderBottomColor: '#2E2A26',
          borderBottomWidth: 1,
          borderBottomStyle: 'solid',
        }}
      >
        <span className="text-base font-semibold" style={{ color: '#E8C98A' }}>
          Forward
        </span>
        <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.07em]" style={{ color: '#4A4540' }}>
          Set up your task list
        </p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {step === 'welcome' ? (
          <div className="mx-auto max-w-lg space-y-6 pt-4">
            <div className="flex gap-3">
              <BotAvatar />
              <div
                className="rounded-lg border px-3 py-2.5 text-sm leading-relaxed"
                style={{
                  backgroundColor: '#1C1916',
                  borderColor: '#2E2A26',
                  color: '#B8B0A8',
                }}
              >
                <p className="mb-0">
                  Forward is built around one daily ritual: plan what matters, do
                  it, then review honestly. First we capture everything on your
                  mind and tag it so your list matches how you think.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="w-full rounded py-3 text-sm font-medium"
              style={{
                backgroundColor: '#E8C98A',
                color: '#1A1208',
                border: 'none',
                cursor: 'pointer',
              }}
              onClick={() => setStep('dump')}
            >
              Begin
            </button>
          </div>
        ) : null}

        {step === 'dump' ? (
          <div className="mx-auto flex max-w-lg flex-col gap-4 pt-2">
            <div className="flex gap-3">
              <BotAvatar />
              <div
                className="rounded-lg border px-3 py-2.5 text-sm"
                style={{
                  backgroundColor: '#1C1916',
                  borderColor: '#2E2A26',
                  color: '#B8B0A8',
                }}
              >
                Write everything at once — work and home, all of it. No format
                needed; I&apos;ll pull out tasks and best-guess tags. You&apos;ll
                fix tags on the next screen.
              </div>
            </div>
            <textarea
              value={dumpText}
              onChange={(e) => setDumpText(e.target.value)}
              rows={12}
              placeholder="Write everything at once — work and home, all of it."
              className="w-full resize-none rounded border px-3 py-3 text-sm outline-none"
              style={{
                backgroundColor: '#1C1916',
                borderColor: '#2E2A26',
                color: '#E8E0D6',
                minHeight: 200,
              }}
            />
            {parseError ? (
              <p className="text-sm" style={{ color: '#C07070' }}>
                {parseError}
              </p>
            ) : null}
            <button
              type="button"
              disabled={!dumpText.trim()}
              className="w-full rounded py-3 text-sm font-medium"
              style={{
                backgroundColor: '#E8C98A',
                color: '#1A1208',
                opacity: !dumpText.trim() ? 0.35 : 1,
                border: 'none',
                cursor: !dumpText.trim() ? 'default' : 'pointer',
              }}
              onClick={() => void runParse()}
            >
              Parse my list
            </button>
          </div>
        ) : null}

        {step === 'parsing' ? (
          <div className="mx-auto flex max-w-lg flex-col items-center gap-6 py-16">
            <div className="flex gap-3 self-stretch">
              <BotAvatar />
              <div
                className="rounded-lg border px-3 py-2.5 text-sm"
                style={{
                  backgroundColor: '#1C1916',
                  borderColor: '#2E2A26',
                  color: '#B8B0A8',
                }}
              >
                Reading your dump and extracting tasks…
              </div>
            </div>
            <div
              className="h-8 w-8 animate-spin rounded-full border-2 border-t-transparent"
              style={{ borderColor: '#2E2A26', borderTopColor: '#E8C98A' }}
              aria-hidden
            />
          </div>
        ) : null}

        {step === 'review' || step === 'saving' ? (
          <div className="mx-auto max-w-2xl pb-28">
            <div className="mb-4 flex gap-3">
              <BotAvatar />
              <div
                className="rounded-lg border px-3 py-2.5 text-sm"
                style={{
                  backgroundColor: '#1C1916',
                  borderColor: '#2E2A26',
                  color: '#B8B0A8',
                }}
              >
                Tap domain or category to adjust. When it looks right, confirm
                below — everything saves to your list.
              </div>
            </div>

            <p
              className="mb-2 text-[10px] font-medium uppercase tracking-[0.07em]"
              style={{ color: '#4A4540' }}
            >
              Review tasks
            </p>
            <ul className="list-none space-y-0 p-0">
              {drafts.map((d, i) => (
                <li
                  key={i}
                  className="flex min-w-0 items-center gap-2 border-b py-1.5"
                  style={{ borderBottomColor: '#2E2A26' }}
                >
                  <span
                    className="min-w-0 flex-1 truncate text-xs"
                    style={{ color: '#B8B0A8' }}
                  >
                    {d.text}
                  </span>
                  <button
                    type="button"
                    className="shrink-0 rounded border-0 bg-transparent p-0"
                    style={{ cursor: 'pointer' }}
                    onClick={(e) =>
                      setDomainMenu({
                        index: i,
                        rect: e.currentTarget.getBoundingClientRect(),
                      })
                    }
                  >
                    <DomainTag domain={d.domain} />
                  </button>
                  <CategoryPill
                    category={categoryForDraft(d)}
                    projectName={d.project}
                    onClick={(el) =>
                      setCategoryMenu({
                        index: i,
                        rect: el.getBoundingClientRect(),
                      })
                    }
                  />
                </li>
              ))}
            </ul>
            {saveError ? (
              <p className="mt-3 text-sm" style={{ color: '#C07070' }}>
                {saveError}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {step === 'review' || step === 'saving' ? (
        <div
          className="shrink-0 border-t px-4 py-3"
          style={{
            backgroundColor: '#1C1916',
            borderTopColor: '#2E2A26',
            borderTopWidth: 1,
            borderTopStyle: 'solid',
          }}
        >
          <button
            type="button"
            disabled={step === 'saving'}
            className="w-full rounded py-3 text-sm font-medium"
            style={{
              backgroundColor: '#E8C98A',
              color: '#1A1208',
              opacity: step === 'saving' ? 0.5 : 1,
              border: 'none',
              cursor: step === 'saving' ? 'wait' : 'pointer',
            }}
            onClick={() => void confirmSave()}
          >
            {step === 'saving' ? 'Saving…' : 'Looks good →'}
          </button>
        </div>
      ) : null}

      {domainMenu ? (
        <DomainPickerMenu
          rect={domainMenu.rect}
          current={drafts[domainMenu.index]?.domain ?? 'Work'}
          onPick={(dom) => updateDraft(domainMenu.index, { domain: dom })}
          onClose={() => setDomainMenu(null)}
        />
      ) : null}

      {categoryMenu && drafts[categoryMenu.index] ? (
        <CategoryDropdown
          domain={drafts[categoryMenu.index].domain}
          rect={categoryMenu.rect}
          categories={categories}
          selectedName={drafts[categoryMenu.index].project}
          onSelect={(name) =>
            updateDraft(categoryMenu.index, { project: name })
          }
          onNewCategory={(name) =>
            void createCategory(
              name,
              drafts[categoryMenu.index].domain,
              categoryMenu.index,
            )
          }
          onClose={() => setCategoryMenu(null)}
        />
      ) : null}
    </div>
  )
}
