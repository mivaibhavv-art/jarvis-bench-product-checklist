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
  Plus,
  Pencil,
  RotateCcw,
  StickyNote,
  Trash2,
} from 'lucide-react'
import { ACCENTS, Button, IconButton, IconChip, Menu, ProgressBar, ProgressRing } from './ui'
import { StepModal, useUI } from './overlays'
import { AddInline } from './AddInline'
import { Seg, StatusBadge } from './Dashboard'
import { log, sectionsOf, stageFromWorkflow, stageStats, stats, syncCompletion, useStore } from '../lib/store'
import { go } from '../lib/router'
import { cn, daysUntil, durationLabel, fmtDate, fmtDateTime, relTime, uid } from '../lib/utils'
import type { Activity, Project, ProjectSection, ProjectStage, ProjectStep, State } from '../types'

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
      const now = Date.now()
      const np: Project = {
        ...structuredClone(src),
        id: nid,
        name: `${src.name} (copy)`,
        createdAt: now,
        updatedAt: now,
        completedAt: undefined,
        archived: false,
        stages: src.stages.map((st) => ({
          ...st,
          id: uid(),
          sections: st.sections.map((sec) => ({
            id: uid(),
            title: sec.title,
            steps: sec.steps.map(({ title, description }) => ({ id: uid(), title, description, done: false })),
          })),
        })),
        activity: [{ id: uid(), at: now, type: 'created', text: '' }],
      }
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
      sectionsOf(pr).forEach((sec) => sec.steps.forEach((x) => ((x.done = false), (x.doneAt = undefined))))
      log(pr, 'unchecked', 'Checklist reset. All steps unchecked.')
      syncCompletion(pr)
    })
  }

  const due = p.dueDate ? daysUntil(p.dueDate) : undefined
  const started = p.startDate ? daysUntil(p.startDate) : 0

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-8 lg:py-10">
      <nav className="flex items-center gap-1.5 text-[13px] text-zinc-500">
        <a href="#/" className="hover:text-ink">
          Projects
        </a>
        <ChevronRight size={13} className="text-zinc-300" />
        <span className="truncate text-ink">{p.name}</span>
      </nav>

      <section className="glass-strong animate-enter relative mt-5 overflow-hidden rounded-[28px]">
        <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-start sm:justify-between sm:p-8">
          <div className="flex min-w-0 items-start gap-4">
            <IconChip accent={p.accent} icon={p.icon} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn('text-[13px] font-medium', ACCENTS[p.accent].text)}>{p.stages.length} stage{p.stages.length === 1 ? '' : 's'}</span>
                <StatusBadge p={p} />
              </div>
              <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">{p.name}</h1>
              {p.description && <p className="mt-2 max-w-2xl whitespace-pre-wrap text-[15px] leading-relaxed text-zinc-500">{p.description}</p>}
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
        </div>

        <div className="relative grid gap-6 border-t border-black/[0.05] px-6 py-6 sm:px-8 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-10">
          <div className="flex items-center gap-5">
            <ProgressRing pct={st.pct} size={104} stroke={9} color={ACCENTS[p.accent].stroke}>
              <div className="text-center leading-none">
                <div className="text-2xl font-semibold tabular-nums tracking-tight text-ink">{st.pct}%</div>
                <div className="mt-1 text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-400">done</div>
              </div>
            </ProgressRing>
            <div>
              <div className="text-3xl font-semibold tabular-nums tracking-tight text-ink">
                {st.done}
                <span className="text-zinc-300"> / {st.total}</span>
              </div>
              <div className="text-sm text-zinc-500">steps checked</div>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
        </div>

        <div className="relative grid gap-x-6 gap-y-3 border-t border-black/[0.05] px-6 py-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
          {p.stages.map((stg) => {
            const ss = stageStats(stg)
            return (
              <a key={stg.id} href={`#stage-${stg.id}`} onClick={(e) => (e.preventDefault(), document.getElementById(`stage-${stg.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <IconChip accent={stg.accent} icon={stg.icon} size="sm" />
                    <span className="truncate font-medium text-zinc-600">{stg.name}</span>
                  </span>
                  <span className="tabular-nums text-zinc-400">
                    {ss.done}/{ss.total}
                  </span>
                </div>
                <ProgressBar pct={ss.pct} accent={stg.accent} />
              </a>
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
            <input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} className="h-3.5 w-3.5 rounded accent-brand-500" />
            Hide completed steps
          </label>
        )}
      </div>

      {tab === 'checklist' ? (
        <div className="mt-4 space-y-10">
          {p.stages.map((stg, i) => (
            <StageBlock key={stg.id} p={p} stage={stg} index={i} m={m} hideDone={hideDone} />
          ))}
          <AddStage p={p} m={m} />
        </div>
      ) : (
        <ActivityLog items={p.activity} />
      )}
    </div>
  )
}

function Meta({ label, value, sub, warn }: { label: string; value: string; sub?: string; warn?: boolean }) {
  return (
    <div className="min-w-0 rounded-2xl border border-white bg-white/60 px-4 py-3">
      <dt className="text-[11px] font-medium uppercase tracking-[0.1em] text-zinc-400">{label}</dt>
      <dd className="mt-1 truncate text-sm font-semibold text-ink">{value}</dd>
      {sub && <dd className={cn('mt-0.5 text-xs', warn ? 'font-medium text-red-600' : 'text-zinc-500')}>{sub}</dd>}
    </div>
  )
}

/* ---------- stage ---------- */

function StageBlock({ p, stage, index, m, hideDone }: { p: Project; stage: ProjectStage; index: number; m: Mut; hideDone: boolean }) {
  const ui = useUI()
  const [collapsed, setCollapsed] = useState(false)
  const ss = stageStats(stage)
  const complete = ss.total > 0 && ss.done === ss.total
  const a = ACCENTS[stage.accent]

  const move = (dir: -1 | 1) =>
    m((pr) => {
      const i = pr.stages.findIndex((x) => x.id === stage.id)
      const j = i + dir
      if (j < 0 || j >= pr.stages.length) return
      ;[pr.stages[i], pr.stages[j]] = [pr.stages[j], pr.stages[i]]
    })

  return (
    <div id={`stage-${stage.id}`} className="scroll-mt-6">
      <header className="flex items-center gap-3 px-1">
        <button onClick={() => setCollapsed((c) => !c)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <IconChip accent={stage.accent} icon={stage.icon} />
          <div className="min-w-0">
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-400">Stage {index + 1}</div>
            <h2 className="flex items-center gap-2 truncate text-xl font-semibold tracking-tight text-ink">
              {stage.name}
              <ChevronDown size={16} className={cn('shrink-0 text-zinc-400 transition-transform', collapsed && '-rotate-90')} />
            </h2>
          </div>
        </button>
        <div className="hidden w-40 sm:block">
          <ProgressBar pct={ss.pct} accent={stage.accent} />
        </div>
        <span className={cn('shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums', complete ? 'bg-emerald-50 text-emerald-700' : cn('bg-white/80', a.text))}>
          {complete ? 'Complete' : `${ss.done}/${ss.total}`}
        </span>
        <Menu
          trigger={() => (
            <IconButton label="Stage actions">
              <MoreHorizontal size={15} />
            </IconButton>
          )}
          items={[
            ...(index > 0 ? [{ label: 'Move stage up', icon: ArrowUp, onClick: () => move(-1) }] : []),
            ...(index < p.stages.length - 1 ? [{ label: 'Move stage down', icon: ArrowDown, onClick: () => move(1) }] : []),
            {
              label: 'Remove stage',
              icon: Trash2,
              danger: true,
              onClick: async () => {
                const ok = await ui.confirm({
                  title: `Remove “${stage.name}” from this project?`,
                  body: `Its ${ss.total} steps and ${ss.done} check marks are removed from this project only. The workflow itself is not affected.`,
                  confirm: 'Remove stage',
                  danger: true,
                })
                if (ok)
                  m((pr) => {
                    pr.stages = pr.stages.filter((x) => x.id !== stage.id)
                    log(pr, 'deleted', `Removed stage “${stage.name}”`)
                    syncCompletion(pr)
                  })
              },
            },
          ]}
        />
      </header>

      {!collapsed && (
        <div className="mt-4 space-y-4">
          {stage.sections.map((sec, si) => (
            <SectionCard key={sec.id} p={p} stageId={stage.id} sec={sec} index={si} m={m} hideDone={hideDone} />
          ))}
          <AddInline
            label="Add section"
            placeholder="Section name"
            className="rounded-2xl border border-dashed border-black/15 py-3 hover:bg-white/60"
            onAdd={(title) =>
              m((pr) => {
                const st = pr.stages.find((x) => x.id === stage.id)
                if (!st) return
                st.sections.push({ id: uid(), title, steps: [] })
                log(pr, 'added', `Added section “${title}” to ${st.name}`)
              })
            }
          />
        </div>
      )}
    </div>
  )
}

function AddStage({ p, m }: { p: Project; m: Mut }) {
  const { state } = useStore()
  const ui = useUI()
  const missing = state.workflows.filter((w) => !p.stages.some((s) => s.workflowId === w.id))
  if (!missing.length) return null
  return (
    <Menu
      trigger={() => (
        <button className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-black/15 py-3 text-[13px] font-medium text-zinc-500 transition-colors hover:bg-white/60 hover:text-ink">
          <Plus size={14} /> Add a stage
        </button>
      )}
      items={missing.map((w) => ({
        label: w.name,
        onClick: () => {
          m((pr) => {
            pr.stages.push(stageFromWorkflow(w))
            log(pr, 'added', `Added stage “${w.name}”`)
            syncCompletion(pr)
          })
          ui.toast(`${w.name} added`)
        },
      }))}
    />
  )
}

/* ---------- section ---------- */

function SectionCard({ p, stageId, sec, index, m, hideDone }: { p: Project; stageId: string; sec: ProjectSection; index: number; m: Mut; hideDone: boolean }) {
  const ui = useUI()
  const [collapsed, setCollapsed] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [title, setTitle] = useState(sec.title)
  const d = sec.steps.filter((x) => x.done).length
  const complete = sec.steps.length > 0 && d === sec.steps.length
  const visible = hideDone ? sec.steps.filter((x) => !x.done) : sec.steps

  const withStage = (fn: (st: ProjectStage, pr: Project) => void) =>
    m((pr) => {
      const st = pr.stages.find((x) => x.id === stageId)
      if (st) fn(st, pr)
    })
  const withSec = (fn: (s: ProjectSection, pr: Project) => void) =>
    withStage((st, pr) => {
      const s = st.sections.find((x) => x.id === sec.id)
      if (s) fn(s, pr)
    })

  const moveSection = (dir: -1 | 1) =>
    withStage((st) => {
      const i = st.sections.findIndex((x) => x.id === sec.id)
      const j = i + dir
      if (j < 0 || j >= st.sections.length) return
      ;[st.sections[i], st.sections[j]] = [st.sections[j], st.sections[i]]
    })

  return (
    <section className="glass animate-enter rounded-3xl">
      <header className={cn('flex items-center gap-2 px-5 py-3.5', !collapsed && 'border-b border-black/[0.05]')}>
        <button onClick={() => setCollapsed((c) => !c)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
          <ChevronDown size={15} className={cn('shrink-0 text-zinc-400 transition-transform', collapsed && '-rotate-90')} />
          <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums', complete ? 'bg-emerald-500 text-white' : 'bg-white text-zinc-500 shadow-sm ring-1 ring-black/[0.05]')}>
            {complete ? <Check size={13} strokeWidth={3} /> : index + 1}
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
                if (t && t !== sec.title) withSec((s, pr) => (log(pr, 'edited', `Renamed section “${s.title}” to “${t}”`), (s.title = t)))
                else setTitle(sec.title)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                if (e.key === 'Escape') (setTitle(sec.title), setRenaming(false))
              }}
              className="h-8 flex-1 rounded-lg border border-brand-300 bg-white px-2 text-[15px] font-semibold text-ink focus:outline-none focus:ring-4 focus:ring-brand-500/15"
            />
          ) : (
            <h2 className="truncate text-[15px] font-semibold tracking-tight text-ink">{sec.title}</h2>
          )}
        </button>
        <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-xs tabular-nums', complete ? 'bg-emerald-50 font-medium text-emerald-700' : 'bg-white/70 text-zinc-500')}>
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
                  withStage((st, pr) => {
                    st.sections = st.sections.filter((x) => x.id !== sec.id)
                    log(pr, 'deleted', `Deleted section “${sec.title}”`)
                    syncCompletion(pr)
                  })
              },
            },
          ]}
        />
      </header>

      {!collapsed && (
        <div className="p-2">
          <div className="space-y-0.5">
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
          {hideDone && visible.length === 0 && sec.steps.length > 0 && <div className="px-3 py-3 text-[13px] text-emerald-700">All steps in this section are complete.</div>}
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
    <div className={cn('group flex items-start gap-3.5 rounded-2xl px-3 py-3 transition-all', step.done ? 'hover:bg-white/50' : 'hover:bg-white/80 hover:shadow-sm')}>
      <button
        onClick={onToggle}
        aria-label={step.done ? 'Uncheck step' : 'Check step'}
        className={cn(
          'mt-px grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20',
          step.done ? cn('border-transparent text-white shadow-brand', ACCENTS[accent].solid) : 'border-black/15 bg-white shadow-sm hover:border-brand-400',
        )}
      >
        {step.done && <Check size={13} strokeWidth={3} className="animate-pop" />}
      </button>

      <div className="min-w-0 flex-1 cursor-pointer" onClick={onToggle}>
        <div className={cn('text-[14.5px] leading-5', step.done ? 'text-zinc-400 line-through decoration-zinc-300' : 'font-medium text-ink')}>{step.title}</div>
        {step.description && <div className={cn('mt-0.5 text-[13px] leading-5', step.done ? 'text-zinc-400' : 'text-zinc-500')}>{step.description}</div>}
        {(step.doneAt || (step.dueDate && !step.done) || step.note) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            {step.doneAt && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 font-medium tabular-nums text-brand-700" title={new Date(step.doneAt).toString()}>
                <Check size={11} strokeWidth={3} /> {fmtDateTime(step.doneAt)}
              </span>
            )}
            {step.dueDate && !step.done && <span className={cn('rounded-full px-2 py-0.5', overdue ? 'bg-red-50 font-medium text-red-600' : 'bg-white/80 text-zinc-600')}>Due {fmtDate(step.dueDate)}</span>}
            {step.note && (
              <span className="inline-flex max-w-full items-start gap-1 rounded-lg bg-amber-50/90 px-2 py-0.5 text-amber-800">
                <StickyNote size={12} className="mt-0.5 shrink-0 text-amber-500" />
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
  created: 'bg-ink',
  checked: 'bg-brand-500',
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
    <div className="glass animate-enter mt-4 overflow-hidden rounded-3xl">
      {groups.map((g) => (
        <div key={g.day}>
          <div className="border-b border-black/[0.05] bg-white/50 px-5 py-2.5 text-xs font-semibold text-zinc-500">{g.day}</div>
          <ol className="relative px-5 py-2 before:absolute before:bottom-4 before:left-[113px] before:top-4 before:w-px before:bg-black/[0.07]">
            {g.items.map((it) => (
              <li key={it.id} className="relative flex items-start gap-3 py-2">
                <span className="w-[76px] shrink-0 pt-px text-xs tabular-nums text-zinc-500">
                  {new Date(it.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
                <span className={cn('relative z-10 mt-1 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-white', DOT[it.type] ?? 'bg-zinc-400')} />
                <span className="min-w-0 flex-1 text-sm text-ink">{it.text}</span>
                <span className="hidden shrink-0 text-xs text-zinc-400 sm:block">{relTime(it.at)}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  )
}
