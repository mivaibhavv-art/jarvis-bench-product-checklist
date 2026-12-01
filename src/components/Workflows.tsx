import { useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, ArrowUpRight, Copy, Info, MoreHorizontal, Pencil, Plus, Rocket, Trash2 } from 'lucide-react'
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
      <header className="animate-rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Workflows<span className="text-zinc-600">.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[15px] text-zinc-400">
            Master checklists. Edit them anytime — new projects get the latest version, running projects keep their own copy.
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus size={16} /> New workflow
        </Button>
      </header>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {state.workflows.map((w, i) => {
          const n = w.sections.reduce((a, s) => a + s.steps.length, 0)
          const used = state.projects.filter((p) => p.workflowId === w.id).length
          return (
            <a
              key={w.id}
              href={`#/w/${w.id}`}
              style={{ animationDelay: `${i * 50}ms` }}
              className="animate-rise group relative flex flex-col overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-b from-white/[0.05] to-white/[0.015] p-6 transition duration-300 hover:-translate-y-0.5 hover:border-white/[0.14] hover:shadow-2xl hover:shadow-black/40"
            >
              <div className={cn('pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-gradient-to-br opacity-[0.15] blur-3xl transition-opacity group-hover:opacity-30', ACCENTS[w.accent].grad)} />
              <IconChip accent={w.accent} icon={w.icon} size="lg" />
              <h3 className="mt-5 text-lg font-semibold tracking-tight text-white">{w.name}</h3>
              <p className="mt-1 line-clamp-2 min-h-[40px] text-sm text-zinc-400">{w.description}</p>
              <div className="mt-5 flex flex-wrap gap-1.5">
                {w.sections.map((s) => (
                  <span key={s.id} className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[11.5px] text-zinc-400 ring-1 ring-inset ring-white/[0.06]">
                    {s.title}
                  </span>
                ))}
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4 text-xs text-zinc-500">
                <span>
                  {n} steps · used in {used} project{used === 1 ? '' : 's'}
                </span>
                <span className="flex items-center gap-1 text-zinc-300 opacity-0 transition group-hover:opacity-100">
                  Edit <ArrowUpRight size={13} />
                </span>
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
  const used = state.projects.filter((p) => p.workflowId === w.id).length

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
      <a href="#/workflows" className="inline-flex items-center gap-1.5 text-sm text-zinc-500 transition hover:text-zinc-200">
        <ArrowLeft size={15} /> Workflows
      </a>

      <section className="animate-rise relative mt-5 overflow-hidden rounded-[28px] border border-white/[0.08] bg-gradient-to-b from-white/[0.06] to-white/[0.015] p-6 sm:p-8">
        <div className={cn('pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gradient-to-br opacity-20 blur-3xl', ACCENTS[w.accent].grad)} />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <IconChip accent={w.accent} icon={w.icon} size="lg" />
            <div>
              <div className="text-xs font-medium uppercase tracking-[0.08em] text-zinc-500">Workflow template</div>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">{w.name}</h1>
              {w.description && <p className="mt-1.5 max-w-xl text-[15px] text-zinc-400">{w.description}</p>}
              <div className="mt-3 text-xs text-zinc-500">
                {w.sections.length} phases · {n} steps · used in {used} project{used === 1 ? '' : 's'} · edited {relTime(w.updatedAt)}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="primary" size="sm" onClick={() => ui.newProject(w.id)}>
              <Rocket size={14} /> Start project
            </Button>
            <Menu
              trigger={() => (
                <IconButton label="Workflow actions" className="h-8 w-8 bg-white/[0.06] ring-1 ring-inset ring-white/10">
                  <MoreHorizontal size={16} />
                </IconButton>
              )}
              items={[
                { label: 'Edit name & color', icon: Pencil, onClick: () => setEditingMeta(true) },
                { label: 'Duplicate workflow', icon: Copy, onClick: duplicate },
                { label: 'Delete workflow', icon: Trash2, onClick: remove, danger: true },
              ]}
            />
          </div>
        </div>
      </section>

      <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-sky-500/[0.06] px-4 py-3 text-[13px] text-sky-200/80 ring-1 ring-inset ring-sky-400/15">
        <Info size={15} className="mt-0.5 shrink-0" />
        Changes here apply to new projects. Projects already running keep their own copy, which you can edit inside the project.
      </div>

      <div className="mt-6 space-y-4">
        {w.sections.map((sec, i) => (
          <TemplateSection key={sec.id} sec={sec} index={i} count={w.sections.length} accent={w.accent} m={m} />
        ))}
        <AddInline
          label="Add phase"
          placeholder="Phase name, e.g. Post-launch review"
          className="rounded-2xl border border-dashed border-white/10 py-3.5"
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
    <section style={{ animationDelay: `${index * 50}ms` }} className="animate-rise overflow-hidden rounded-3xl border border-white/[0.07] bg-white/[0.02]">
      <header className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
        <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-semibold', ACCENTS[accent].soft, ACCENTS[accent].text)}>
          {index + 1}
        </span>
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
            className="h-8 flex-1 rounded-lg bg-white/[0.06] px-2 text-[15px] font-semibold text-white ring-1 ring-violet-400/50 focus:outline-none"
          />
        ) : (
          <button onClick={() => setRenaming(true)} className="group/t flex min-w-0 flex-1 items-center gap-2 text-left">
            <h2 className="truncate text-[15px] font-semibold tracking-tight text-white">{sec.title}</h2>
            <Pencil size={13} className="shrink-0 text-zinc-600 opacity-0 transition group-hover/t:opacity-100" />
          </button>
        )}
        <span className="text-xs tabular-nums text-zinc-500">{sec.steps.length} steps</span>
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

      <div className="border-t border-white/[0.05] px-2 pb-2 pt-1 sm:px-3">
        {sec.steps.map((st, i) => (
          <div key={st.id} className="group flex items-start gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-white/[0.03]">
            <span className="mt-[3px] w-5 shrink-0 text-right font-mono text-[11px] text-zinc-600">{i + 1}</span>
            <button className="min-w-0 flex-1 text-left" onClick={() => setEditStep(st.id)}>
              <div className="text-[14.5px] leading-snug text-zinc-100">{st.title}</div>
              {st.description && <div className="mt-0.5 text-[13px] text-zinc-500">{st.description}</div>}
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
                className="hover:!text-red-300"
                onClick={() => withSec((s) => (s.steps = s.steps.filter((x) => x.id !== st.id)))}
              >
                <Trash2 size={14} />
              </IconButton>
            </div>
          </div>
        ))}
        <AddInline
          label="Add step"
          placeholder="Describe the step"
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
      subtitle={initial ? undefined : 'Create a blank template, then add phases and steps.'}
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
              <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Data release" />
            </Field>
          </div>
        </div>
        <Field label="Description" hint="optional">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[64px]" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <div className="mb-2 text-[13px] font-medium text-zinc-300">Color</div>
            <div className="flex gap-2">
              {ACCENT_KEYS.map((a) => (
                <button
                  type="button"
                  key={a}
                  aria-label={a}
                  onClick={() => setAccent(a)}
                  className={cn('h-8 w-8 rounded-full bg-gradient-to-br transition', ACCENTS[a].grad, accent === a ? 'ring-2 ring-white ring-offset-2 ring-offset-zinc-900' : 'opacity-60 hover:opacity-100')}
                />
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 text-[13px] font-medium text-zinc-300">Icon</div>
            <div className="flex gap-1.5">
              {ICON_KEYS.map((k) => {
                const I = ICONS[k]
                return (
                  <button
                    type="button"
                    key={k}
                    aria-label={k}
                    onClick={() => setIcon(k)}
                    className={cn('grid h-8 w-8 place-items-center rounded-lg transition', icon === k ? 'bg-white text-zinc-900' : 'bg-white/[0.05] text-zinc-400 hover:text-white')}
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
