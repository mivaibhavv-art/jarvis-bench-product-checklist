import { useMemo, useState, type ReactNode } from 'react'
import { AlertTriangle, ArrowUpRight, CheckCircle2, CircleDot, ListChecks, Plus, Search, User } from 'lucide-react'
import { ACCENTS, Badge, Button, IconChip, ProgressRing } from './ui'
import { useUI } from './overlays'
import { useStore, stats, status, type Status } from '../lib/store'
import { cn, dueLabel, fmtDate, relTime } from '../lib/utils'
import type { Project } from '../types'

export function StatusBadge({ p }: { p: Project }) {
  const s = status(p)
  if (s === 'done') return <Badge className="bg-emerald-50/90 text-emerald-700 ring-emerald-200/70">Completed</Badge>
  if (s === 'archived') return <Badge className="bg-white/70 text-zinc-500 ring-black/[0.06]">Archived</Badge>
  if (s === 'overdue') return <Badge className="bg-red-50/90 text-red-600 ring-red-200/70">{dueLabel(p.dueDate!)}</Badge>
  if (p.dueDate) return <Badge className="bg-brand-50/90 text-brand-700 ring-brand-100">{dueLabel(p.dueDate)}</Badge>
  return <Badge className="bg-white/70 text-zinc-600 ring-black/[0.06]">In progress</Badge>
}

export function PageHeader({ eyebrow, title, accent, description, actions }: { eyebrow?: string; title: string; accent?: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="animate-enter flex flex-wrap items-end justify-between gap-5">
      <div>
        {eyebrow && <p className="text-[13px] font-medium text-brand-600">{eyebrow}</p>}
        <h1 className="mt-1 text-4xl font-semibold tracking-[-0.03em] text-ink sm:text-5xl">
          {title}
          {accent && <span className="font-display font-normal italic tracking-normal text-brand-500"> {accent}</span>}
        </h1>
        {description && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-zinc-500">{description}</p>}
      </div>
      {actions}
    </header>
  )
}

function ProjectCard({ p, i }: { p: Project; i: number }) {
  const s = stats(p)
  const a = ACCENTS[p.accent]
  return (
    <a
      href={`#/p/${p.id}`}
      style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}
      className="glass animate-enter group relative flex flex-col rounded-3xl p-5 transition-all duration-300 hover:-translate-y-1 hover:bg-white/80 hover:shadow-lift"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <IconChip accent={p.accent} icon={p.icon} />
          <div className="min-w-0">
            <div className={cn('text-xs font-medium', a.text)}>{p.workflowName}</div>
            <StatusBadge p={p} />
          </div>
        </div>
        <ProgressRing pct={s.pct} size={52} stroke={5} color={a.stroke}>
          <span className="text-[12px] font-semibold tabular-nums text-ink">{s.pct}%</span>
        </ProgressRing>
      </div>

      <h3 className="mt-5 line-clamp-2 min-h-[48px] text-[17px] font-semibold leading-snug tracking-tight text-ink">{p.name}</h3>

      <div className="mt-4 flex items-center gap-1">
        {p.sections.map((sec) => {
          const d = sec.steps.filter((x) => x.done).length
          const t = sec.steps.length || 1
          return (
            <div key={sec.id} title={`${sec.title}: ${d}/${sec.steps.length}`} className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.06]">
              <div className={cn('h-full rounded-full bg-gradient-to-r', a.bar)} style={{ width: `${(d / t) * 100}%` }} />
            </div>
          )
        })}
      </div>
      <div className="mt-2 text-xs text-zinc-500">
        <span className="font-medium tabular-nums text-ink">{s.done}</span> of {s.total} steps · {p.sections.length} phases
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-black/[0.05] pt-3.5 text-xs text-zinc-500">
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          {p.owner ? (
            <>
              <User size={12} /> {p.owner}
            </>
          ) : (
            <>Started {fmtDate(p.startDate)}</>
          )}
        </span>
        <span className="flex items-center gap-1">
          {relTime(p.updatedAt)}
          <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-white opacity-0 transition-all group-hover:opacity-100">
            <ArrowUpRight size={13} />
          </span>
        </span>
      </div>
    </a>
  )
}

export function Dashboard() {
  const { state } = useStore()
  const ui = useUI()
  const [q, setQ] = useState('')
  const [wf, setWf] = useState<string>('all')
  const [view, setView] = useState<'open' | 'done' | 'archived'>('open')

  const counts = useMemo(() => {
    const c: Record<Status, number> = { active: 0, overdue: 0, done: 0, archived: 0 }
    for (const p of state.projects) c[status(p)]++
    const weekAgo = Date.now() - 7 * 86400000
    let checked = 0
    for (const p of state.projects) for (const s of p.sections) for (const st of s.steps) if (st.doneAt && st.doneAt > weekAgo) checked++
    return { ...c, checked }
  }, [state.projects])

  const list = state.projects
    .filter((p) => {
      const s = status(p)
      if (view === 'open' && !(s === 'active' || s === 'overdue')) return false
      if (view === 'done' && s !== 'done') return false
      if (view === 'archived' && s !== 'archived') return false
      if (wf !== 'all' && p.workflowId !== wf) return false
      if (q && !`${p.name} ${p.owner} ${p.workflowName}`.toLowerCase().includes(q.toLowerCase())) return false
      return true
    })
    .sort((a, b) => b.updatedAt - a.updatedAt)

  const tiles = [
    { label: 'In progress', value: counts.active + counts.overdue, icon: CircleDot, tone: 'bg-brand-50 text-brand-600' },
    { label: 'Overdue', value: counts.overdue, icon: AlertTriangle, tone: counts.overdue ? 'bg-red-50 text-red-600' : 'bg-black/[0.04] text-zinc-400' },
    { label: 'Completed', value: counts.done, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' },
    { label: 'Steps checked this week', value: counts.checked, icon: ListChecks, tone: 'bg-ink text-white' },
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-12">
      <PageHeader
        eyebrow={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
        title="Projects,"
        accent="on track."
        description="Every launch runs on its own copy of a workflow, with each check timestamped."
        actions={
          <Button variant="primary" onClick={() => ui.newProject()} className="hidden lg:inline-flex">
            <Plus size={16} /> New project
          </Button>
        }
      />

      <div className="mt-9 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t, i) => (
          <div key={t.label} style={{ animationDelay: `${i * 40}ms` }} className="glass animate-enter rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-zinc-500">{t.label}</span>
              <span className={cn('grid h-8 w-8 place-items-center rounded-full', t.tone)}>
                <t.icon size={15} />
              </span>
            </div>
            <div className="mt-3 text-4xl font-semibold tabular-nums tracking-tight text-ink">{t.value}</div>
          </div>
        ))}
      </div>

      {state.projects.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="mt-10 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Seg value={view} onChange={setView} options={[['open', 'Open'], ['done', 'Completed'], ['archived', 'Archived']]} />
              <div className="flex flex-wrap gap-1.5">
                <Chip on={wf === 'all'} onClick={() => setWf('all')}>
                  All
                </Chip>
                {state.workflows.map((w) => (
                  <Chip key={w.id} on={wf === w.id} onClick={() => setWf(w.id)}>
                    <span className={cn('h-1.5 w-1.5 rounded-full', ACCENTS[w.accent].dot)} />
                    {w.name}
                  </Chip>
                ))}
              </div>
            </div>
            <label className="relative block lg:w-72">
              <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search projects"
                className="h-10 w-full rounded-full border border-white bg-white/70 pl-10 pr-4 text-sm text-ink shadow-glass backdrop-blur placeholder:text-zinc-400 focus:border-brand-300 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
              />
            </label>
          </div>

          {list.length ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((p, i) => (
                <ProjectCard key={p.id} p={p} i={i} />
              ))}
            </div>
          ) : (
            <div className="glass mt-5 rounded-3xl px-6 py-16 text-center text-sm text-zinc-500">No projects match these filters.</div>
          )}
        </>
      )}
    </div>
  )
}

function EmptyState() {
  const { state } = useStore()
  const ui = useUI()
  return (
    <div className="glass animate-enter mt-10 rounded-[28px] p-6 sm:p-8">
      <h2 className="text-xl font-semibold tracking-tight text-ink">Start your first project</h2>
      <p className="mt-1.5 max-w-lg text-sm text-zinc-500">Choose a workflow. Its checklist is copied into the new project and every check is timestamped.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {state.workflows.map((w) => {
          const n = w.sections.reduce((a, s) => a + s.steps.length, 0)
          return (
            <button
              key={w.id}
              onClick={() => ui.newProject(w.id)}
              className="group rounded-2xl border border-white bg-white/70 p-5 text-left shadow-glass transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-lift"
            >
              <IconChip accent={w.accent} icon={w.icon} size="lg" />
              <div className="mt-4 font-semibold text-ink">{w.name}</div>
              <div className="mt-0.5 text-xs text-zinc-500">
                {w.sections.length} phases · {n} steps
              </div>
              <p className="mt-3 line-clamp-2 text-[13px] leading-5 text-zinc-500">{w.description}</p>
              <div className="mt-4 flex items-center gap-1 text-[13px] font-medium text-brand-600">
                Create project <ArrowUpRight size={14} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition-all',
        on ? 'bg-ink text-white shadow-[0_6px_16px_-8px_rgba(11,11,15,0.6)]' : 'border border-white bg-white/60 text-zinc-600 backdrop-blur hover:bg-white hover:text-ink',
      )}
    >
      {children}
    </button>
  )
}

export function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="inline-flex rounded-full border border-white bg-white/50 p-1 shadow-glass backdrop-blur">
      {options.map(([v, l]) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={cn(
            'h-7 rounded-full px-3.5 text-[13px] font-medium transition-all',
            value === v ? 'bg-white text-ink shadow-[0_2px_8px_-2px_rgba(11,11,15,0.15)]' : 'text-zinc-500 hover:text-ink',
          )}
        >
          {l}
        </button>
      ))}
    </div>
  )
}
