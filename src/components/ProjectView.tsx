import { useState } from 'react'
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Copy,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  StickyNote,
  Trash2,
} from 'lucide-react'
import { ACCENTS, Button, IconButton, IconChip, Menu, ProgressBar } from './ui'
import { StepModal, useUI } from './overlays'
import { AddInline } from './AddInline'
import { Seg, StatusBadge } from './Dashboard'
import { log, projectFromWorkflow, stats, syncCompletion, useStore } from '../lib/store'
import { go } from '../lib/router'
import { cn, daysUntil, durationLabel, fmtDate, fmtDateTime, relTime, uid } from '../lib/utils'
import type { Activity, Project, ProjectSection, ProjectStep, State } from '../types'

type Mut = (fn: (p: Project, s: State) => void) => void

export function ProjectView({ id }: { id: string }) {
  const { state, mutate } = useStore()
  const ui = useUI()
  const [tab, setTab] = useState<'checklist' | 'activity'>('checklist')
  const [hideDone, setHideDone] = useState(false)
  const p = state.projects.find((x) => x.id === id)

  if (!p)
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <p className="text-sm text-zinc-500">This project does not exist or has been deleted.</p>
        <Button className="mt-5" onClick={() => go('/')}>
          <ArrowLeft size={15} /> Back to projects
        </Button>
      </div>
    )

  const m: Mut = (fn) =>
    mutate((s) => {
      const proj = s.projects.find((x) => x.id === id)
      if (proj) fn(proj, s)
    })

  const st = stats(p)

  const duplicate = () => {
    const nid = uid()
    mutate((s) => {
      const src = s.projects.find((x) => x.id === id)!
      const np = projectFromWorkflow(
        {
          id: src.workflowId,
          name: src.workflowName,
          accent: src.accent,
          icon: src.icon,
          description: '',
          createdAt: 0,
          updatedAt: 0,
          sections: src.sections.map((sec) => ({ ...sec, steps: sec.steps.map(({ id, title, description }) => ({ id, title, description })) })),
        },
        { id: nid, name: `${src.name} (copy)`, owner: src.owner, description: src.description, startDate: src.startDate, dueDate: src.dueDate },
      )
      np.activity[0].text = `Duplicated from “${src.name}”`
      s.projects.unshift(np)
    })
    ui.toast('Project duplicated')
    go(`/p/${nid}`)
  }

  const remove = async () => {
    const ok = await ui.confirm({
      title: `Delete “${p.name}”?`,
      body: 'All check marks and activity for this project will be permanently removed. Archive the project instead if you may need it later.',
      confirm: 'Delete project',
      danger: true,
    })
    if (!ok) return
    mutate((s) => {
      s.projects = s.projects.filter((x) => x.id !== id)
    })
    ui.toast('Project deleted')
    go('/')
  }

  const resetAll = async () => {
    const ok = await ui.confirm({
      title: 'Uncheck all steps?',
      body: 'All check marks and their timestamps will be cleared. The activity log keeps a record of the reset.',
      confirm: 'Reset checklist',
      danger: true,
    })
    if (!ok) return
    m((pr) => {
      pr.sections.forEach((sec) => sec.steps.forEach((x) => ((x.done = false), (x.doneAt = undefined))))
      log(pr, 'unchecked', 'Checklist reset. All steps unchecked.')
      syncCompletion(pr)
    })
  }

  const due = p.dueDate ? daysUntil(p.dueDate) : undefined
  const started = p.startDate ? daysUntil(p.startDate) : 0

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-8">
      <nav className="flex items-center gap-1.5 text-[13px] text-zinc-500">
        <a href="#/" className="hover:text-zinc-900">
          Projects
        </a>
        <ChevronRight size={13} className="text-zinc-300" />
        <span className="truncate text-zinc-900">{p.name}</span>
      </nav>

      <header className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <IconChip accent={p.accent} icon={p.icon} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-zinc-900">{p.name}</h1>
              <StatusBadge p={p} />
            </div>
            <p className="mt-0.5 text-sm text-zinc-500">{p.workflowName} workflow</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button size="sm" onClick={() => ui.editProject(p)}>
            <Pencil size={13} /> Edit details
          </Button>
          <Menu
            trigger={() => (
              <Button size="sm" aria-label="More actions" className="w-8 px-0">
                <MoreHorizontal size={15} />
              </Button>
            )}
            items={[
              { label: 'Duplicate project', icon: Copy, onClick: duplicate },
              { label: 'Reset all checks', icon: RotateCcw, onClick: resetAll },
              p.archived
                ? { label: 'Unarchive', icon: ArchiveRestore, onClick: () => m((pr) => ((pr.archived = false), log(pr, 'archived', 'Project unarchived'))) }
                : {
                    label: 'Archive',
                    icon: Archive,
                    onClick: () => {
                      m((pr) => ((pr.archived = true), log(pr, 'archived', 'Project archived')))
                      ui.toast('Project archived')
                    },
                  },
              { label: 'Delete project', icon: Trash2, onClick: remove, danger: true },
            ]}
          />
        </div>
      </header>

      {p.description && <p className="mt-4 max-w-3xl whitespace-pre-wrap text-sm leading-relaxed text-zinc-600">{p.description}</p>}

      {/* summary */}
      <section className="mt-6 rounded-lg border border-zinc-200 bg-white">
        <dl className="grid grid-cols-2 divide-zinc-200 sm:grid-cols-5 sm:divide-x">
          <Meta label="Progress" value={`${st.pct}%`} sub={`${st.done} of ${st.total} steps`} />
          <Meta label="Owner" value={p.owner || '—'} />
          <Meta label="Start date" value={fmtDate(p.startDate)} sub={!p.completedAt && started > 0 ? `Starts in ${started} days` : !p.completedAt && p.startDate ? `Day ${1 - started}` : undefined} />
          <Meta
            label="Target date"
            value={fmtDate(p.dueDate)}
            sub={due !== undefined && !p.completedAt ? (due >= 0 ? `${due} days left` : `${-due} days overdue`) : undefined}
            warn={due !== undefined && due < 0 && !p.completedAt}
          />
          <Meta
            label={p.completedAt ? 'Completed' : 'Created'}
            value={fmtDateTime(p.completedAt ?? p.createdAt)}
            sub={p.completedAt ? `Took ${durationLabel(p.createdAt, p.completedAt)}` : undefined}
          />
        </dl>
        <div className="grid gap-x-6 gap-y-3 border-t border-zinc-200 px-5 py-4 sm:grid-cols-2 lg:grid-cols-4">
          {p.sections.map((sec) => {
            const d = sec.steps.filter((x) => x.done).length
            const t = sec.steps.length
            return (
              <div key={sec.id}>
                <div className="mb-1.5 flex justify-between gap-2 text-xs">
                  <span className="truncate text-zinc-600">{sec.title}</span>
                  <span className="tabular-nums text-zinc-400">
                    {d}/{t}
                  </span>
                </div>
                <ProgressBar pct={t ? (d / t) * 100 : 0} accent={p.accent} className="h-1" />
              </div>
            )
          })}
        </div>
      </section>

      {/* tabs */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <Seg
          value={tab}
          onChange={setTab}
          options={[
            ['checklist', 'Checklist'],
            ['activity', `Activity (${p.activity.length})`],
          ]}
        />
        {tab === 'checklist' && (
          <label className="flex cursor-pointer select-none items-center gap-2 text-[13px] text-zinc-600">
            <input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} className="h-3.5 w-3.5 rounded border-zinc-300 accent-zinc-900" />
            Hide completed steps
          </label>
        )}
      </div>

      {tab === 'checklist' ? (
        <div className="mt-4 space-y-4">
          {p.sections.map((sec, si) => (
            <SectionCard key={sec.id} p={p} sec={sec} index={si} m={m} hideDone={hideDone} />
          ))}
          <AddInline
            label="Add section"
            placeholder="Section name"
            className="border border-dashed border-zinc-300"
            onAdd={(title) =>
              m((pr) => {
                pr.sections.push({ id: uid(), title, steps: [] })
                log(pr, 'added', `Added section “${title}”`)
              })
            }
          />
        </div>
      ) : (
        <ActivityLog items={p.activity} />
      )}
    </div>
  )
}

function Meta({ label, value, sub, warn }: { label: string; value: string; sub?: string; warn?: boolean }) {
  return (
    <div className="min-w-0 px-5 py-4">
      <dt className="text-xs font-medium text-zinc-500">{label}</dt>
      <dd className="mt-1 truncate text-sm font-semibold text-zinc-900">{value}</dd>
      {sub && <dd className={cn('mt-0.5 text-xs', warn ? 'font-medium text-red-600' : 'text-zinc-500')}>{sub}</dd>}
    </div>
  )
}

/* ---------- section ---------- */

function SectionCard({ p, sec, index, m, hideDone }: { p: Project; sec: ProjectSection; index: number; m: Mut; hideDone: boolean }) {
  const ui = useUI()
  const [collapsed, setCollapsed] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [title, setTitle] = useState(sec.title)
  const d = sec.steps.filter((x) => x.done).length
  const complete = sec.steps.length > 0 && d === sec.steps.length
  const visible = hideDone ? sec.steps.filter((x) => !x.done) : sec.steps

  const withSec = (fn: (s: ProjectSection, pr: Project) => void) =>
    m((pr) => {
      const s = pr.sections.find((x) => x.id === sec.id)
      if (s) fn(s, pr)
    })

  const moveSection = (dir: -1 | 1) =>
    m((pr) => {
      const i = pr.sections.findIndex((x) => x.id === sec.id)
      const j = i + dir
      if (j < 0 || j >= pr.sections.length) return
      ;[pr.sections[i], pr.sections[j]] = [pr.sections[j], pr.sections[i]]
    })

  return (
    <section className="rounded-lg border border-zinc-200 bg-white">
      <header className={cn('flex items-center gap-2 px-4 py-2.5', !collapsed && 'border-b border-zinc-100')}>
        <button onClick={() => setCollapsed((c) => !c)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
          <ChevronDown size={15} className={cn('shrink-0 text-zinc-400 transition-transform', collapsed && '-rotate-90')} />
          <span className="text-xs font-medium tabular-nums text-zinc-400">{String(index + 1).padStart(2, '0')}</span>
          {renaming ? (
            <input
              autoFocus
              value={title}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => {
                setRenaming(false)
                const t = title.trim()
                if (t && t !== sec.title) withSec((s, pr) => (log(pr, 'edited', `Renamed section “${s.title}” to “${t}”`), (s.title = t)))
                else setTitle(sec.title)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                if (e.key === 'Escape') (setTitle(sec.title), setRenaming(false))
              }}
              className="h-7 flex-1 rounded border border-zinc-300 px-2 text-sm font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
          ) : (
            <h2 className="truncate text-sm font-semibold text-zinc-900">{sec.title}</h2>
          )}
        </button>
        <span className={cn('shrink-0 text-xs tabular-nums', complete ? 'font-medium text-emerald-600' : 'text-zinc-400')}>
          {complete ? 'Complete' : `${d}/${sec.steps.length}`}
        </span>
        <Menu
          trigger={() => (
            <IconButton label="Section actions">
              <MoreHorizontal size={15} />
            </IconButton>
          )}
          items={[
            { label: 'Rename section', icon: Pencil, onClick: () => setRenaming(true) },
            {
              label: 'Check all in section',
              icon: CheckCheck,
              onClick: () =>
                withSec((s, pr) => {
                  const now = Date.now()
                  let n = 0
                  s.steps.forEach((x) => !x.done && ((x.done = true), (x.doneAt = now), n++))
                  if (n) log(pr, 'checked', `Checked all ${n} remaining steps in “${s.title}”`)
                  syncCompletion(pr)
                }),
            },
            { label: 'Move up', icon: ArrowUp, onClick: () => moveSection(-1) },
            { label: 'Move down', icon: ArrowDown, onClick: () => moveSection(1) },
            {
              label: 'Delete section',
              icon: Trash2,
              danger: true,
              onClick: async () => {
                const ok = await ui.confirm({
                  title: `Delete “${sec.title}”?`,
                  body: `This removes the section and its ${sec.steps.length} steps from this project only. The workflow is not affected.`,
                  confirm: 'Delete section',
                  danger: true,
                })
                if (ok)
                  m((pr) => {
                    pr.sections = pr.sections.filter((x) => x.id !== sec.id)
                    log(pr, 'deleted', `Deleted section “${sec.title}”`)
                    syncCompletion(pr)
                  })
              },
            },
          ]}
        />
      </header>

      {!collapsed && (
        <div className="p-1.5">
          <div className="divide-y divide-zinc-100">
            {visible.map((step, i) => (
              <StepRow
                key={step.id}
                step={step}
                accent={p.accent}
                first={i === 0}
                last={i === visible.length - 1}
                onToggle={() =>
                  withSec((s, pr) => {
                    const x = s.steps.find((y) => y.id === step.id)!
                    x.done = !x.done
                    x.doneAt = x.done ? Date.now() : undefined
                    log(pr, x.done ? 'checked' : 'unchecked', `${x.done ? 'Checked' : 'Unchecked'} “${x.title}”`)
                    syncCompletion(pr)
                  })
                }
                onSave={(dft) =>
                  withSec((s, pr) => {
                    const x = s.steps.find((y) => y.id === step.id)!
                    Object.assign(x, dft)
                    log(pr, 'edited', `Edited step “${x.title}”`)
                  })
                }
                onMove={(dir) =>
                  withSec((s) => {
                    const a = s.steps.findIndex((y) => y.id === step.id)
                    const b = a + dir
                    if (b < 0 || b >= s.steps.length) return
                    ;[s.steps[a], s.steps[b]] = [s.steps[b], s.steps[a]]
                  })
                }
                onDelete={async () => {
                  const ok = await ui.confirm({ title: 'Delete this step?', body: `“${step.title}” will be removed from this project.`, confirm: 'Delete step', danger: true })
                  if (ok)
                    withSec((s, pr) => {
                      s.steps = s.steps.filter((y) => y.id !== step.id)
                      log(pr, 'deleted', `Deleted step “${step.title}”`)
                      syncCompletion(pr)
                    })
                }}
              />
            ))}
          </div>
          {hideDone && visible.length === 0 && sec.steps.length > 0 && <div className="px-3 py-2.5 text-[13px] text-zinc-500">All steps in this section are complete.</div>}
          <AddInline
            label="Add step"
            placeholder="Step description"
            onAdd={(title) =>
              withSec((s, pr) => {
                s.steps.push({ id: uid(), title, done: false })
                log(pr, 'added', `Added step “${title}” to ${s.title}`)
                syncCompletion(pr)
              })
            }
          />
        </div>
      )}
    </section>
  )
}

/* ---------- step ---------- */

function StepRow({
  step,
  accent,
  first,
  last,
  onToggle,
  onSave,
  onMove,
  onDelete,
}: {
  step: ProjectStep
  accent: Project['accent']
  first: boolean
  last: boolean
  onToggle: () => void
  onSave: (d: { title: string; description?: string; dueDate?: string; note?: string }) => void
  onMove: (dir: -1 | 1) => void
  onDelete: () => void
}) {
  const [editing, setEditing] = useState(false)
  const overdue = !step.done && step.dueDate && daysUntil(step.dueDate) < 0
  return (
    <div className="group flex items-start gap-3 rounded-md px-2.5 py-2.5 transition-colors hover:bg-zinc-50">
      <button
        onClick={onToggle}
        aria-label={step.done ? 'Uncheck step' : 'Check step'}
        className={cn(
          'mt-px grid h-[18px] w-[18px] shrink-0 place-items-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20',
          step.done ? cn('border-transparent text-white', ACCENTS[accent].solid) : 'border-zinc-300 bg-white hover:border-zinc-500',
        )}
      >
        {step.done && <Check size={12} strokeWidth={3} />}
      </button>

      <div className="min-w-0 flex-1 cursor-pointer" onClick={onToggle}>
        <div className={cn('text-sm leading-5', step.done ? 'text-zinc-400 line-through decoration-zinc-300' : 'text-zinc-900')}>{step.title}</div>
        {step.description && <div className={cn('mt-0.5 text-[13px] leading-5', step.done ? 'text-zinc-400' : 'text-zinc-500')}>{step.description}</div>}
        {(step.doneAt || (step.dueDate && !step.done) || step.note) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            {step.doneAt && (
              <span className="tabular-nums text-zinc-500" title={new Date(step.doneAt).toString()}>
                Completed {fmtDateTime(step.doneAt)}
              </span>
            )}
            {step.dueDate && !step.done && <span className={overdue ? 'font-medium text-red-600' : 'text-zinc-500'}>Due {fmtDate(step.dueDate)}</span>}
            {step.note && (
              <span className="inline-flex max-w-full items-start gap-1 text-zinc-600">
                <StickyNote size={12} className="mt-0.5 shrink-0 text-zinc-400" />
                <span className="whitespace-pre-wrap">{step.note}</span>
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
        <IconButton label="Edit step" onClick={() => setEditing(true)}>
          <Pencil size={13} />
        </IconButton>
        <Menu
          trigger={() => (
            <IconButton label="Step actions">
              <MoreHorizontal size={14} />
            </IconButton>
          )}
          items={[
            ...(first ? [] : [{ label: 'Move up', icon: ArrowUp, onClick: () => onMove(-1) }]),
            ...(last ? [] : [{ label: 'Move down', icon: ArrowDown, onClick: () => onMove(1) }]),
            { label: 'Delete step', icon: Trash2, onClick: onDelete, danger: true },
          ]}
        />
      </div>

      {editing && (
        <StepModal
          heading="Edit step"
          withProjectFields
          initial={{ title: step.title, description: step.description, dueDate: step.dueDate, note: step.note }}
          onSave={onSave}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  )
}

/* ---------- activity ---------- */

const DOT: Record<Activity['type'], string> = {
  created: 'bg-zinc-900',
  checked: 'bg-emerald-500',
  unchecked: 'bg-zinc-400',
  added: 'bg-sky-500',
  edited: 'bg-amber-500',
  deleted: 'bg-red-500',
  completed: 'bg-emerald-600',
  reopened: 'bg-orange-500',
  archived: 'bg-zinc-400',
}

function ActivityLog({ items }: { items: Activity[] }) {
  const groups: { day: string; items: Activity[] }[] = []
  for (const it of items) {
    const day = new Date(it.at).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    const g = groups[groups.length - 1]
    if (g && g.day === day) g.items.push(it)
    else groups.push({ day, items: [it] })
  }
  return (
    <div className="mt-4 overflow-hidden rounded-lg border border-zinc-200 bg-white">
      {groups.map((g) => (
        <div key={g.day}>
          <div className="border-b border-zinc-100 bg-zinc-50 px-4 py-2 text-xs font-medium text-zinc-500">{g.day}</div>
          <ol className="divide-y divide-zinc-100">
            {g.items.map((it) => (
              <li key={it.id} className="flex items-start gap-3 px-4 py-2.5">
                <span className="w-[76px] shrink-0 pt-px text-xs tabular-nums text-zinc-500">
                  {new Date(it.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
                <span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', DOT[it.type] ?? 'bg-zinc-400')} />
                <span className="min-w-0 flex-1 text-sm text-zinc-800">{it.text}</span>
                <span className="hidden shrink-0 text-xs text-zinc-400 sm:block">{relTime(it.at)}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  )
}
