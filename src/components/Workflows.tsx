import { useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, ChevronRight, Copy, Info, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from './Dashboard'
import { ACCENTS, Button, Field, ICONS, IconButton, IconChip, Input, Menu, Modal, Textarea } from './ui'
import { StepModal, useUI } from './overlays'
import { AddInline } from './AddInline'
import { useStore } from '../lib/store'
import { go } from '../lib/router'
import { cn, relTime, uid } from '../lib/utils'
import type { Accent, IconKey, Section, Workflow } from '../types'

/* ---------- list ---------- */

export function WorkflowsView() {
  const { state, mutate } = useStore()
  const ui = useUI()
  const [creating, setCreating] = useState(false)

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-12">
      <PageHeader
        eyebrow="Templates"
        title="Workflows,"
        accent="your playbooks."
        description="Each workflow is a stage. New projects copy the current version of every stage; existing projects keep their own copy."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus size={15} /> New workflow
          </Button>
        }
      />

      <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {state.workflows.map((w) => {
          const n = w.sections.reduce((a, s) => a + s.steps.length, 0)
          const used = state.projects.filter((p) => p.stages.some((x) => x.workflowId === w.id)).length
          return (
            <a
              key={w.id}
              href={`#/w/${w.id}`}
              className="glass animate-enter group flex flex-col rounded-3xl p-6 transition-all duration-300 hover:-translate-y-1 hover:bg-white/80 hover:shadow-lift"
            >
              <div className="flex items-center gap-3">
                <IconChip accent={w.accent} icon={w.icon} size="lg" />
                <div className="min-w-0">
                  <h3 className="truncate text-[17px] font-semibold tracking-tight text-ink">{w.name}</h3>
                  <div className="text-xs text-zinc-500">
                    {w.sections.length} phases · {n} steps
                  </div>
                </div>
              </div>
              <p className="mt-3 line-clamp-2 min-h-[40px] text-[13px] leading-5 text-zinc-500">{w.description}</p>
              <ol className="mt-4 space-y-2 border-t border-black/[0.05] pt-4">
                {w.sections.map((s, i) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="flex min-w-0 items-center gap-2.5 text-zinc-700">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-[10px] font-semibold tabular-nums text-zinc-500 shadow-sm">{i + 1}</span>
                      <span className="truncate">{s.title}</span>
                    </span>
                    <span className="rounded-full bg-white/70 px-2 text-xs tabular-nums text-zinc-500">{s.steps.length}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-5 flex items-center justify-between border-t border-black/[0.05] pt-3.5 text-xs text-zinc-500">
                <span>
                  Used in {used} project{used === 1 ? '' : 's'}
                </span>
                <span className="font-medium text-brand-600 transition-transform group-hover:translate-x-0.5">Edit →</span>
              </div>
            </a>
          )
        })}
      </div>

      {creating && (
        <WorkflowMetaModal
          onClose={() => setCreating(false)}
          onSave={(meta) => {
            const id = uid()
            mutate((s) => {
              s.workflows.push({ id, ...meta, sections: [{ id: uid(), title: 'Phase 1', steps: [] }], createdAt: Date.now(), updatedAt: Date.now() })
            })
            ui.toast('Workflow created')
            go(`/w/${id}`)
          }}
        />
      )}
    </div>
  )
}

/* ---------- editor ---------- */

export function WorkflowEditor({ id }: { id: string }) {
  const { state, mutate } = useStore()
  const ui = useUI()
  const [editingMeta, setEditingMeta] = useState(false)
  const w = state.workflows.find((x) => x.id === id)

  if (!w)
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <p className="text-zinc-400">This workflow doesn’t exist.</p>
        <Button className="mt-6" onClick={() => go('/workflows')}>
          <ArrowLeft size={16} /> All workflows
        </Button>
      </div>
    )

  const m = (fn: (w: Workflow) => void) =>
    mutate((s) => {
      const x = s.workflows.find((y) => y.id === id)
      if (x) {
        fn(x)
        x.updatedAt = Date.now()
      }
    })

  const n = w.sections.reduce((a, s) => a + s.steps.length, 0)
  const used = state.projects.filter((p) => p.stages.some((x) => x.workflowId === w.id)).length

  const duplicate = () => {
    const nid = uid()
    mutate((s) => {
      s.workflows.push({
        ...structuredClone(w),
        id: nid,
        name: `${w.name} (copy)`,
        sections: w.sections.map((sec) => ({ id: uid(), title: sec.title, steps: sec.steps.map((st) => ({ ...st, id: uid() })) })),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      })
    })
    ui.toast('Workflow duplicated')
    go(`/w/${nid}`)
  }

  const remove = async () => {
    const ok = await ui.confirm({
      title: `Delete “${w.name}” workflow?`,
      body: used
        ? `${used} project${used === 1 ? '' : 's'} were created from it — they keep their own copy and won’t be affected.`
        : 'This removes the template. It can’t be undone.',
      confirm: 'Delete workflow',
      danger: true,
    })
    if (!ok) return
    mutate((s) => {
      s.workflows = s.workflows.filter((x) => x.id !== id)
    })
    ui.toast('Workflow deleted')
    go('/workflows')
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-8 lg:py-10">
      <nav className="flex items-center gap-1.5 text-[13px] text-zinc-500">
        <a href="#/workflows" className="hover:text-ink">
          Workflows
        </a>
        <ChevronRight size={13} className="text-zinc-300" />
        <span className="truncate text-ink">{w.name}</span>
      </nav>

      <header className="glass-strong animate-enter relative mt-5 flex flex-col gap-5 overflow-hidden rounded-[28px] p-6 sm:flex-row sm:items-start sm:justify-between sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="relative flex min-w-0 items-start gap-4">
          <IconChip accent={w.accent} icon={w.icon} size="lg" />
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-ink">{w.name}</h1>
            {w.description && <p className="mt-0.5 max-w-xl text-sm text-zinc-500">{w.description}</p>}
            <div className="mt-1.5 text-xs text-zinc-400">
              {w.sections.length} phases · {n} steps · used in {used} project{used === 1 ? '' : 's'} · last edited {relTime(w.updatedAt)}
            </div>
          </div>
        </div>
        <div className="relative flex shrink-0 items-center gap-2">
          <Button variant="primary" size="sm" onClick={() => ui.newProject()}>
            <Plus size={14} /> New project
          </Button>
          <Menu
            trigger={() => (
              <Button size="sm" aria-label="Workflow actions" className="w-8 px-0">
                <MoreHorizontal size={15} />
              </Button>
            )}
            items={[
              { label: 'Edit name and color', icon: Pencil, onClick: () => setEditingMeta(true) },
              { label: 'Duplicate workflow', icon: Copy, onClick: duplicate },
              { label: 'Delete workflow', icon: Trash2, onClick: remove, danger: true },
            ]}
          />
        </div>
      </header>

      <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-brand-100 bg-brand-50/70 px-4 py-3 text-[13px] text-brand-800 backdrop-blur">
        <Info size={15} className="mt-0.5 shrink-0 text-brand-500" />
        Changes apply to projects created after this point. Existing projects keep their own copy, which can be edited inside the project.
      </div>

      <div className="mt-6 space-y-4">
        {w.sections.map((sec, i) => (
          <TemplateSection key={sec.id} sec={sec} index={i} count={w.sections.length} accent={w.accent} m={m} />
        ))}
        <AddInline
          label="Add phase"
          placeholder="Phase name"
          className="rounded-2xl border border-dashed border-black/15 py-3 hover:bg-white/60"
          onAdd={(title) => m((x) => x.sections.push({ id: uid(), title, steps: [] }))}
        />
      </div>

      {editingMeta && (
        <WorkflowMetaModal
          initial={w}
          onClose={() => setEditingMeta(false)}
          onSave={(meta) => {
            m((x) => Object.assign(x, meta))
            ui.toast('Workflow updated')
          }}
        />
      )}
    </div>
  )
}

function TemplateSection({
  sec,
  index,
  count,
  accent,
  m,
}: {
  sec: Section
  index: number
  count: number
  accent: Accent
  m: (fn: (w: Workflow) => void) => void
}) {
  const ui = useUI()
  const [renaming, setRenaming] = useState(false)
  const [title, setTitle] = useState(sec.title)
  const [editStep, setEditStep] = useState<string | null>(null)

  const withSec = (fn: (s: Section) => void) =>
    m((w) => {
      const s = w.sections.find((x) => x.id === sec.id)
      if (s) fn(s)
    })
  const moveSec = (dir: -1 | 1) =>
    m((w) => {
      const a = w.sections.findIndex((x) => x.id === sec.id)
      const b = a + dir
      if (b >= 0 && b < w.sections.length) [w.sections[a], w.sections[b]] = [w.sections[b], w.sections[a]]
    })
  const moveStep = (sid: string, dir: -1 | 1) =>
    withSec((s) => {
      const a = s.steps.findIndex((x) => x.id === sid)
      const b = a + dir
      if (b >= 0 && b < s.steps.length) [s.steps[a], s.steps[b]] = [s.steps[b], s.steps[a]]
    })

  const editing = sec.steps.find((s) => s.id === editStep)

  return (
    <section className="glass animate-enter rounded-3xl">
      <header className="flex items-center gap-2.5 border-b border-black/[0.05] px-5 py-3.5">
        <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums text-white', ACCENTS[accent].solid)}>{index + 1}</span>
        {renaming ? (
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => {
              setRenaming(false)
              const t = title.trim()
              if (t) withSec((s) => (s.title = t))
              else setTitle(sec.title)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
              if (e.key === 'Escape') (setTitle(sec.title), setRenaming(false))
            }}
            className="h-8 flex-1 rounded-lg border border-brand-300 bg-white px-2 text-[15px] font-semibold text-ink focus:outline-none focus:ring-4 focus:ring-brand-500/15"
          />
        ) : (
          <button onClick={() => setRenaming(true)} className="group/t flex min-w-0 flex-1 items-center gap-2 text-left">
            <h2 className="truncate text-[15px] font-semibold tracking-tight text-ink">{sec.title}</h2>
            <Pencil size={12} className="shrink-0 text-zinc-400 opacity-0 transition group-hover/t:opacity-100" />
          </button>
        )}
        <span className="text-xs tabular-nums text-zinc-400">{sec.steps.length} steps</span>
        <Menu
          trigger={() => (
            <IconButton label="Phase actions">
              <MoreHorizontal size={16} />
            </IconButton>
          )}
          items={[
            { label: 'Rename phase', icon: Pencil, onClick: () => setRenaming(true) },
            ...(index > 0 ? [{ label: 'Move up', icon: ArrowUp, onClick: () => moveSec(-1) }] : []),
            ...(index < count - 1 ? [{ label: 'Move down', icon: ArrowDown, onClick: () => moveSec(1) }] : []),
            {
              label: 'Delete phase',
              icon: Trash2,
              danger: true,
              onClick: async () => {
                if (
                  await ui.confirm({
                    title: `Delete “${sec.title}”?`,
                    body: `The phase and its ${sec.steps.length} steps will be removed from this template.`,
                    confirm: 'Delete phase',
                    danger: true,
                  })
                )
                  m((w) => (w.sections = w.sections.filter((x) => x.id !== sec.id)))
              },
            },
          ]}
        />
      </header>

      <div className="p-2">
        {sec.steps.map((st, i) => (
          <div key={st.id} className="group flex items-start gap-3 rounded-2xl px-3 py-2.5 transition-all hover:bg-white/80 hover:shadow-sm">
            <span className="mt-0.5 w-5 shrink-0 text-right text-xs tabular-nums text-zinc-400">{i + 1}.</span>
            <button className="min-w-0 flex-1 text-left" onClick={() => setEditStep(st.id)}>
              <div className="text-[14.5px] font-medium leading-5 text-ink">{st.title}</div>
              {st.description && <div className="mt-0.5 text-[13px] leading-5 text-zinc-500">{st.description}</div>}
            </button>
            <div className="flex shrink-0 items-center opacity-100 transition sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
              <IconButton label="Move up" disabled={i === 0} onClick={() => moveStep(st.id, -1)} className="disabled:opacity-30">
                <ArrowUp size={14} />
              </IconButton>
              <IconButton label="Move down" disabled={i === sec.steps.length - 1} onClick={() => moveStep(st.id, 1)} className="disabled:opacity-30">
                <ArrowDown size={14} />
              </IconButton>
              <IconButton label="Edit step" onClick={() => setEditStep(st.id)}>
                <Pencil size={14} />
              </IconButton>
              <IconButton
                label="Delete step"
                className="hover:!bg-red-50 hover:!text-red-600"
                onClick={() => withSec((s) => (s.steps = s.steps.filter((x) => x.id !== st.id)))}
              >
                <Trash2 size={14} />
              </IconButton>
            </div>
          </div>
        ))}
        <AddInline
          label="Add step"
          placeholder="Step description"
          onAdd={(t) => withSec((s) => s.steps.push({ id: uid(), title: t }))}
        />
      </div>

      {editing && (
        <StepModal
          heading="Edit step"
          initial={{ title: editing.title, description: editing.description }}
          onClose={() => setEditStep(null)}
          onSave={(d) =>
            withSec((s) => {
              const x = s.steps.find((y) => y.id === editing.id)
              if (x) Object.assign(x, { title: d.title, description: d.description })
            })
          }
        />
      )}
    </section>
  )
}

/* ---------- meta modal ---------- */

const ACCENT_KEYS: Accent[] = ['violet', 'rose', 'emerald', 'sky', 'amber']
const ICON_KEYS: IconKey[] = ['cpu', 'mic', 'star', 'layers', 'rocket', 'flask']

function WorkflowMetaModal({
  initial,
  onClose,
  onSave,
}: {
  initial?: Workflow
  onClose: () => void
  onSave: (m: { name: string; description: string; accent: Accent; icon: IconKey }) => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [accent, setAccent] = useState<Accent>(initial?.accent ?? 'sky')
  const [icon, setIcon] = useState<IconKey>(initial?.icon ?? 'layers')
  const save = () => {
    if (!name.trim()) return
    onSave({ name: name.trim(), description: description.trim(), accent, icon })
    onClose()
  }
  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit workflow' : 'New workflow'}
      subtitle={initial ? undefined : 'Create an empty workflow, then add phases and steps.'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!name.trim()} onClick={save}>
            {initial ? 'Save' : 'Create workflow'}
          </Button>
        </>
      }
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <div className="flex items-center gap-4">
          <IconChip accent={accent} icon={icon} size="lg" />
          <div className="flex-1">
            <Field label="Name">
              <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dataset release" />
            </Field>
          </div>
        </div>
        <Field label="Description" hint="optional">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[64px]" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 text-[13px] font-medium text-zinc-700">Color</div>
            <div className="flex gap-2">
              {ACCENT_KEYS.map((a) => (
                <button
                  type="button"
                  key={a}
                  aria-label={a}
                  onClick={() => setAccent(a)}
                  className={cn('h-8 w-8 rounded-full transition', ACCENTS[a].solid, accent === a ? 'ring-2 ring-ink ring-offset-2 ring-offset-cream-50' : 'opacity-60 hover:opacity-100')}
                />
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1.5 text-[13px] font-medium text-zinc-700">Icon</div>
            <div className="flex gap-1.5">
              {ICON_KEYS.map((k) => {
                const I = ICONS[k]
                return (
                  <button
                    type="button"
                    key={k}
                    aria-label={k}
                    onClick={() => setIcon(k)}
                    className={cn('grid h-8 w-8 place-items-center rounded-full border transition-colors', icon === k ? 'border-ink bg-ink text-white' : 'border-white bg-white/80 text-zinc-500 shadow-sm hover:text-ink')}
                  >
                    <I size={15} />
                  </button>
                )
              })}
            </div>
          </div>
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
