import { useMemo, useState } from 'react'
import { AlertTriangle, ArrowUpRight, CalendarClock, CheckCheck, CircleDot, Plus, Search, User } from 'lucide-react'
import { ACCENTS, Badge, Button, IconChip, ProgressBar } from './ui'
import { useUI } from './overlays'
import { useStore, stats, status, type Status } from '../lib/store'
import { cn, dueLabel, fmtDate, relTime } from '../lib/utils'
import type { Project } from '../types'

export function StatusBadge({ p }: { p: Project }) {
  const s = status(p)
  if (s === 'done')
    return (
      <Badge className="bg-emerald-500/10 text-emerald-300 ring-emerald-400/20">
        <CheckCheck size={12} /> Done
      </Badge>
    )
  if (s === 'archived') return <Badge className="bg-white/5 text-zinc-400 ring-white/10">Archived</Badge>
  if (s === 'overdue')
    return (
      <Badge className="bg-red-500/10 text-red-300 ring-red-400/20">
        <AlertTriangle size={12} /> {dueLabel(p.dueDate!)}
      </Badge>
    )
  if (p.dueDate) {
    const soon = dueLabel(p.dueDate)
    return (
      <Badge className="bg-white/5 text-zinc-300 ring-white/10">
        <CalendarClock size={12} /> {soon}
      </Badge>
    )
  }
  return (
    <Badge className="bg-white/5 text-zinc-400 ring-white/10">
      <CircleDot size={12} /> In progress
    </Badge>
  )
}

function ProjectCard({ p, i }: { p: Project; i: number }) {
  const s = stats(p)
  return (
    <a
      href={`#/p/${p.id}`}
      style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
      className="animate-rise group relative flex flex-col overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-b from-white/[0.05] to-white/[0.015] p-5 transition duration-300 hover:-translate-y-0.5 hover:border-white/[0.14] hover:shadow-2xl hover:shadow-black/40"
    >
      <div
        className={cn(
          'pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-gradient-to-br opacity-[0.12] blur-3xl transition-opacity group-hover:opacity-25',
          ACCENTS[p.accent].grad,
        )}
      />
      <div className="flex items-start justify-between gap-3">
        <IconChip accent={p.accent} icon={p.icon} />
        <StatusBadge p={p} />
      </div>
      <div className="mt-4 min-h-[64px]">
        <div className={cn('text-xs font-medium', ACCENTS[p.accent].text)}>{p.workflowName}</div>
        <h3 className="mt-1 line-clamp-2 text-[17px] font-semibold leading-snug tracking-tight text-white">{p.name}</h3>
      </div>
      <div className="mt-4">
        <div className="mb-2 flex items-baseline justify-between text-xs">
          <span className="text-zinc-400">
            <span className="font-medium tabular-nums text-zinc-100">{s.done}</span> / {s.total} steps
          </span>
          <span className="font-semibold tabular-nums text-zinc-200">{s.pct}%</span>
        </div>
        <ProgressBar pct={s.pct} accent={p.accent} />
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3.5 text-xs text-zinc-500">
        <span className="flex items-center gap-1.5 truncate">
          {p.owner ? (
            <>
              <User size={12} /> {p.owner}
            </>
          ) : (
            <>Started {fmtDate(p.startDate)}</>
          )}
        </span>
        <span className="flex items-center gap-1">
          Updated {relTime(p.updatedAt)}
          <ArrowUpRight size={13} className="opacity-0 transition group-hover:opacity-100" />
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
    { label: 'In progress', value: counts.active + counts.overdue, tone: 'text-white' },
    { label: 'Overdue', value: counts.overdue, tone: counts.overdue ? 'text-red-300' : 'text-white' },
    { label: 'Completed', value: counts.done, tone: 'text-emerald-300' },
    { label: 'Steps checked · 7d', value: counts.checked, tone: 'text-violet-300' },
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-12">
      <header className="animate-rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-zinc-500">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Projects<span className="text-zinc-600">.</span>
          </h1>
          <p className="mt-2 max-w-lg text-[15px] text-zinc-400">
            Every launch gets its own copy of the checklist, so no step gets left behind.
          </p>
        </div>
        <Button variant="primary" onClick={() => ui.newProject()} className="hidden lg:inline-flex">
          <Plus size={16} strokeWidth={2.5} /> New project
        </Button>
      </header>

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t, i) => (
          <div
            key={t.label}
            style={{ animationDelay: `${i * 50}ms` }}
            className="animate-rise rounded-2xl border border-white/[0.06] bg-white/[0.025] px-5 py-4"
          >
            <div className={cn('text-3xl font-semibold tabular-nums tracking-tight', t.tone)}>{t.value}</div>
            <div className="mt-1 text-[13px] text-zinc-500">{t.label}</div>
          </div>
        ))}
      </div>

      {state.projects.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="mt-10 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <Seg value={view} onChange={setView} options={[['open', 'Open'], ['done', 'Completed'], ['archived', 'Archived']]} />
              <span className="mx-1 hidden h-5 w-px bg-white/10 sm:block" />
              <Chip on={wf === 'all'} onClick={() => setWf('all')}>
                All workflows
              </Chip>
              {state.workflows.map((w) => (
                <Chip key={w.id} on={wf === w.id} onClick={() => setWf(w.id)}>
                  <span className={cn('h-1.5 w-1.5 rounded-full', ACCENTS[w.accent].dot)} />
                  {w.name}
                </Chip>
              ))}
            </div>
            <label className="relative block lg:w-64">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search projects"
                className="h-9 w-full rounded-xl bg-white/[0.04] pl-9 pr-3 text-sm text-zinc-100 ring-1 ring-inset ring-white/10 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-400/50"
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
            <div className="mt-5 rounded-3xl border border-dashed border-white/10 px-6 py-16 text-center text-sm text-zinc-500">
              No projects match this view.
            </div>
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
    <div className="animate-rise mt-10 rounded-[28px] border border-white/[0.07] bg-gradient-to-b from-white/[0.04] to-transparent p-6 sm:p-10">
      <h2 className="text-xl font-semibold tracking-tight text-white">Start your first project</h2>
      <p className="mt-1.5 max-w-md text-sm text-zinc-400">
        Pick a workflow. Its whole checklist is copied into a new project where you tick steps off, and every check is
        timestamped.
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {state.workflows.map((w) => {
          const n = w.sections.reduce((a, s) => a + s.steps.length, 0)
          return (
            <button
              key={w.id}
              onClick={() => ui.newProject(w.id)}
              className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 text-left transition hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.05]"
            >
              <div className={cn('pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br opacity-20 blur-2xl', ACCENTS[w.accent].grad)} />
              <IconChip accent={w.accent} icon={w.icon} size="lg" />
              <div className="mt-4 font-semibold text-white">{w.name}</div>
              <div className="mt-1 line-clamp-2 text-[13px] text-zinc-400">{w.description}</div>
              <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
                {n} steps · {w.sections.length} phases
                <span className="flex items-center gap-1 text-zinc-300 opacity-0 transition group-hover:opacity-100">
                  Start <ArrowUpRight size={13} />
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex h-8 items-center gap-2 rounded-full px-3 text-[13px] transition',
        on ? 'bg-white/[0.1] text-white ring-1 ring-inset ring-white/15' : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200',
      )}
    >
      {children}
    </button>
  )
}

export function Seg<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (v: T) => void
  options: [T, string][]
}) {
  return (
    <div className="flex rounded-xl bg-white/[0.04] p-0.5 ring-1 ring-inset ring-white/[0.07]">
      {options.map(([v, l]) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={cn(
            'h-7 rounded-[10px] px-3 text-[13px] transition',
            value === v ? 'bg-white/[0.1] text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200',
          )}
        >
          {l}
        </button>
      ))}
    </div>
  )
}
