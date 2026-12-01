import { useState } from 'react'
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarClock,
  Check,
  CheckCheck,
  ChevronDown,
  CircleDashed,
  Copy,
  Eye,
  EyeOff,
  History,
  ListChecks,
  MoreHorizontal,
  Pencil,
  PlusCircle,
  RotateCcw,
  StickyNote,
  Trash2,
  Undo2,
} from 'lucide-react'
import { ACCENTS, Button, IconButton, IconChip, Menu, ProgressBar, ProgressRing } from './ui'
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
  const [tab, setTab] = useState<'checklist' | 'timeline'>('checklist')
  const [hideDone, setHideDone] = useState(false)
  const p = state.projects.find((x) => x.id === id)

  if (!p)
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <p className="text-zinc-400">This project doesn’t exist (it may have been deleted).</p>
        <Button className="mt-6" onClick={() => go('/')}>
          <ArrowLeft size={16} /> Back to projects
        </Button>
      </div>
    )

  const m: Mut = (fn) =>
    mutate((s) => {
      const proj = s.projects.find((x) => x.id === id)
      if (proj) fn(proj, s)
    })

  const st = stats(p)
  const a = ACCENTS[p.accent]

  const duplicate = () => {
    const nid = uid()
    mutate((s) => {
      const src = s.projects.find((x) => x.id === id)!
      const fake = {
        id: src.workflowId,
        name: src.workflowName,
        accent: src.accent,
        icon: src.icon,
        description: '',
        createdAt: 0,
        updatedAt: 0,
        sections: src.sections.map((sec) => ({ ...sec, steps: sec.steps.map(({ id, title, description }) => ({ id, title, description })) })),
      }
      const np = projectFromWorkflow(fake, {
        id: nid,
        name: `${src.name} (copy)`,
        owner: src.owner,
        description: src.description,
        startDate: src.startDate,
        dueDate: src.dueDate,
      })
      np.activity[0].text = `Duplicated from “${src.name}”`
      s.projects.unshift(np)
    })
    ui.toast('Project duplicated')
    go(`/p/${nid}`)
  }

  const remove = async () => {
    const ok = await ui.confirm({
      title: `Delete “${p.name}”?`,
      body: 'All check marks and the timeline for this project will be permanently removed. Archive it instead if you might need it later.',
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
      title: 'Uncheck every step?',
      body: 'All check marks and their timestamps will be cleared. The timeline keeps a record of the reset.',
      confirm: 'Reset checklist',
      danger: true,
    })
    if (!ok) return
    m((pr) => {
      pr.sections.forEach((sec) => sec.steps.forEach((x) => ((x.done = false), (x.doneAt = undefined))))
      log(pr, 'unchecked', 'Checklist reset — all steps unchecked')
      syncCompletion(pr)
    })
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-8 lg:py-10">
      <a href="#/" className="inline-flex items-center gap-1.5 text-sm text-zinc-500 transition hover:text-zinc-200">
        <ArrowLeft size={15} /> Projects
      </a>

      {/* hero */}
      <section className="animate-rise relative mt-5 overflow-hidden rounded-[28px] border border-white/[0.08] bg-gradient-to-b from-white/[0.06] to-white/[0.015] p-6 sm:p-8">
        <div className={cn('pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gradient-to-br opacity-20 blur-3xl', a.grad)} />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <IconChip accent={p.accent} icon={p.icon} size="sm" />
              <span className={cn('text-sm font-medium', a.text)}>{p.workflowName}</span>
              <StatusBadge p={p} />
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white sm:text-[32px] sm:leading-tight">{p.name}</h1>
            {p.description && <p className="mt-2 max-w-2xl whitespace-pre-wrap text-[15px] text-zinc-400">{p.description}</p>}
          </div>
          <div className="flex items-center gap-2 self-start">
            <Button size="sm" onClick={() => ui.editProject(p)}>
              <Pencil size={14} /> Edit
            </Button>
            <Menu
              trigger={() => (
                <IconButton label="More actions" className="h-8 w-8 bg-white/[0.06] ring-1 ring-inset ring-white/10">
                  <MoreHorizontal size={16} />
                </IconButton>
              )}
              items={[
                { label: 'Duplicate project', icon: Copy, onClick: duplicate },
                { label: 'Reset all checks', icon: RotateCcw, onClick: resetAll },
                p.archived
                  ? {
                      label: 'Unarchive',
                      icon: ArchiveRestore,
                      onClick: () => m((pr) => ((pr.archived = false), log(pr, 'archived', 'Project unarchived'))),
                    }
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
        </div>

        <div className="relative mt-8 grid gap-6 lg:grid-cols-[auto_1fr] lg:items-center">
          <div className="flex items-center gap-5">
            <ProgressRing pct={st.pct} size={92} stroke={8} color={a.stroke}>
              <div className="text-center">
                <div className="text-xl font-semibold tabular-nums text-white">{st.pct}%</div>
              </div>
            </ProgressRing>
            <div>
              <div className="text-2xl font-semibold tabular-nums text-white">
                {st.done}
                <span className="text-zinc-500"> / {st.total}</span>
              </div>
              <div className="text-sm text-zinc-400">steps checked</div>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-white/[0.07] sm:grid-cols-4 lg:border-l lg:pl-8">
            <Meta label="Owner" value={p.owner || '—'} />
            <Meta label="Started" value={fmtDate(p.startDate)} />
            <Meta
              label="Target"
              value={fmtDate(p.dueDate)}
              sub={
                p.dueDate && !p.completedAt
                  ? daysUntil(p.dueDate) >= 0
                    ? `${daysUntil(p.dueDate)} days left`
                    : `${-daysUntil(p.dueDate)} days late`
                  : undefined
              }
              warn={!!p.dueDate && !p.completedAt && daysUntil(p.dueDate) < 0}
            />
            <Meta
              label={p.completedAt ? 'Completed' : 'Running'}
              value={
                p.completedAt
                  ? fmtDateTime(p.completedAt)
                  : p.startDate && daysUntil(p.startDate) > 0
                    ? `Starts in ${daysUntil(p.startDate)}d`
                    : `Day ${p.startDate ? 1 - daysUntil(p.startDate) : 1}`
              }
              sub={p.completedAt ? `in ${durationLabel(p.createdAt, p.completedAt)}` : `since ${fmtDateTime(p.createdAt)}`}
            />
          </dl>
        </div>

        <div className="relative mt-7 grid gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
          {p.sections.map((sec) => {
            const d = sec.steps.filter((x) => x.done).length
            const t = sec.steps.length
            return (
              <div key={sec.id}>
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="truncate text-zinc-400">{sec.title}</span>
                  <span className="tabular-nums text-zinc-500">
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
            ['timeline', `Timeline · ${p.activity.length}`],
          ]}
        />
        {tab === 'checklist' && (
          <Button variant="ghost" size="sm" onClick={() => setHideDone((h) => !h)}>
            {hideDone ? <Eye size={14} /> : <EyeOff size={14} />} {hideDone ? 'Show completed' : 'Hide completed'}
          </Button>
        )}
      </div>

      {tab === 'checklist' ? (
        <div className="mt-4 space-y-4">
          {p.sections.map((sec, si) => (
            <SectionCard key={sec.id} p={p} sec={sec} index={si} m={m} hideDone={hideDone} />
          ))}
          <AddInline
            label="Add section"
            placeholder="New section name, e.g. Post-launch"
            className="rounded-2xl border border-dashed border-white/10 py-3.5"
            onAdd={(title) =>
              m((pr) => {
                pr.sections.push({ id: uid(), title, steps: [] })
                log(pr, 'added', `Added section “${title}”`)
              })
            }
          />
        </div>
      ) : (
        <Timeline items={p.activity} />
      )}
    </div>
  )
}

function Meta({ label, value, sub, warn }: { label: string; value: string; sub?: string; warn?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className="mt-1 truncate text-sm font-medium text-zinc-100">{value}</dd>
      {sub && <dd className={cn('text-xs', warn ? 'text-red-300' : 'text-zinc-500')}>{sub}</dd>}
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
    <section
      style={{ animationDelay: `${index * 50}ms` }}
      className="animate-rise overflow-hidden rounded-3xl border border-white/[0.07] bg-white/[0.02]"
    >
      <header className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
        <button onClick={() => setCollapsed((c) => !c)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span
            className={cn(
              'grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-semibold tabular-nums',
              complete ? cn('bg-gradient-to-br text-white', ACCENTS[p.accent].grad) : 'bg-white/[0.06] text-zinc-400',
            )}
          >
            {complete ? <Check size={14} strokeWidth={3} /> : index + 1}
          </span>
          {renaming ? (
            <input
              autoFocus
              value={title}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => {
                setRenaming(false)
                const t = title.trim()
                if (t && t !== sec.title) withSec((s, pr) => (log(pr, 'edited', `Renamed section “${s.title}” → “${t}”`), (s.title = t)))
                else setTitle(sec.title)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                if (e.key === 'Escape') (setTitle(sec.title), setRenaming(false))
              }}
              className="h-8 flex-1 rounded-lg bg-white/[0.06] px-2 text-[15px] font-semibold text-white ring-1 ring-violet-400/50 focus:outline-none"
            />
          ) : (
            <h2 className="truncate text-[15px] font-semibold tracking-tight text-white">{sec.title}</h2>
          )}
          <span className="shrink-0 text-xs tabular-nums text-zinc-500">
            {d}/{sec.steps.length}
          </span>
          <ChevronDown size={16} className={cn('ml-auto shrink-0 text-zinc-500 transition', collapsed && '-rotate-90')} />
        </button>
        <Menu
          trigger={() => (
            <IconButton label="Section actions">
              <MoreHorizontal size={16} />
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
                  body: `This removes the section and its ${sec.steps.length} steps from this project only. The workflow template is not affected.`,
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
        <div className="border-t border-white/[0.05] px-2 pb-2 pt-1 sm:px-3">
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
                const ok = await ui.confirm({
                  title: 'Delete this step?',
                  body: `“${step.title}” will be removed from this project.`,
                  confirm: 'Delete step',
                  danger: true,
                })
                if (ok)
                  withSec((s, pr) => {
                    s.steps = s.steps.filter((y) => y.id !== step.id)
                    log(pr, 'deleted', `Deleted step “${step.title}”`)
                    syncCompletion(pr)
                  })
              }}
            />
          ))}
          {hideDone && visible.length === 0 && sec.steps.length > 0 && (
            <div className="px-3 py-3 text-sm text-zinc-500">All {sec.steps.length} steps done ✓</div>
          )}
          <AddInline
            label="Add step"
            placeholder="What else must happen in this phase?"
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
    <div className="group relative flex items-start gap-3.5 rounded-2xl px-3 py-3 transition hover:bg-white/[0.03]">
      <button
        onClick={onToggle}
        aria-label={step.done ? 'Uncheck step' : 'Check step'}
        className={cn(
          'mt-0.5 grid h-[22px] w-[22px] shrink-0 place-items-center rounded-[7px] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/60',
          step.done
            ? cn('bg-gradient-to-br text-white shadow-md', ACCENTS[accent].grad)
            : 'ring-[1.5px] ring-inset ring-zinc-600 hover:ring-zinc-300',
        )}
      >
        {step.done && <Check key="c" size={14} strokeWidth={3.2} className="animate-pop" />}
      </button>

      <div className="min-w-0 flex-1 cursor-pointer" onClick={onToggle}>
        <div
          className={cn(
            'text-[14.5px] leading-snug transition-colors',
            step.done ? 'text-zinc-500 line-through decoration-zinc-600' : 'text-zinc-100',
          )}
        >
          {step.title}
        </div>
        {step.description && <div className={cn('mt-1 text-[13px] leading-relaxed', step.done ? 'text-zinc-600' : 'text-zinc-400')}>{step.description}</div>}
        {(step.doneAt || step.dueDate || step.note) && (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
            {step.doneAt && (
              <span className="inline-flex items-center gap-1 font-mono text-[11.5px] text-emerald-300/80" title={new Date(step.doneAt).toString()}>
                <CheckCheck size={12} /> {fmtDateTime(step.doneAt)}
              </span>
            )}
            {step.dueDate && !step.done && (
              <span className={cn('inline-flex items-center gap-1', overdue ? 'text-red-300' : 'text-zinc-400')}>
                <CalendarClock size={12} /> Due {fmtDate(step.dueDate)}
              </span>
            )}
            {step.note && (
              <span className="inline-flex max-w-full items-start gap-1 rounded-md bg-amber-400/[0.08] px-1.5 py-0.5 text-amber-200/90">
                <StickyNote size={12} className="mt-px shrink-0" /> <span className="whitespace-pre-wrap">{step.note}</span>
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center opacity-100 transition sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
        <IconButton label="Edit step" onClick={() => setEditing(true)}>
          <Pencil size={14} />
        </IconButton>
        <Menu
          trigger={() => (
            <IconButton label="Step actions">
              <MoreHorizontal size={15} />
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

/* ---------- timeline ---------- */

const TL_ICON: Record<Activity['type'], { icon: typeof Check; cls: string }> = {
  created: { icon: PlusCircle, cls: 'bg-violet-500/15 text-violet-300' },
  checked: { icon: Check, cls: 'bg-emerald-500/15 text-emerald-300' },
  unchecked: { icon: Undo2, cls: 'bg-zinc-500/15 text-zinc-300' },
  added: { icon: PlusCircle, cls: 'bg-sky-500/15 text-sky-300' },
  edited: { icon: Pencil, cls: 'bg-amber-500/15 text-amber-300' },
  deleted: { icon: Trash2, cls: 'bg-red-500/15 text-red-300' },
  completed: { icon: ListChecks, cls: 'bg-emerald-500/25 text-emerald-200' },
  reopened: { icon: CircleDashed, cls: 'bg-orange-500/15 text-orange-300' },
  archived: { icon: Archive, cls: 'bg-zinc-500/15 text-zinc-300' },
}

function Timeline({ items }: { items: Activity[] }) {
  const groups: { day: string; items: Activity[] }[] = []
  for (const it of items) {
    const day = new Date(it.at).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    const g = groups[groups.length - 1]
    if (g && g.day === day) g.items.push(it)
    else groups.push({ day, items: [it] })
  }
  return (
    <div className="animate-rise mt-4 rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5 sm:p-7">
      <div className="mb-6 flex items-center gap-2 text-sm text-zinc-400">
        <History size={16} /> Every change to this project, with exact time.
      </div>
      <div className="space-y-8">
        {groups.map((g) => (
          <div key={g.day}>
            <div className="mb-3 text-xs font-medium uppercase tracking-[0.08em] text-zinc-500">{g.day}</div>
            <ol className="relative space-y-1 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-white/[0.07]">
              {g.items.map((it) => {
                const { icon: I, cls } = TL_ICON[it.type] ?? TL_ICON.edited
                return (
                  <li key={it.id} className="relative flex items-start gap-3.5 rounded-xl py-1.5">
                    <span className={cn('relative z-10 grid h-[31px] w-[31px] shrink-0 place-items-center rounded-full ring-4 ring-zinc-950', cls)}>
                      <I size={14} />
                    </span>
                    <div className="min-w-0 flex-1 pt-1">
                      <div className="text-sm text-zinc-200">{it.text}</div>
                      <div className="mt-0.5 font-mono text-[11.5px] text-zinc-500">
                        {new Date(it.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' })} ·{' '}
                        {relTime(it.at)}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        ))}
      </div>
    </div>
  )
}
