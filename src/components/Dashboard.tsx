import { useMemo, useState, type ReactNode } from 'react'
import { ChevronRight, Plus, Search } from 'lucide-react'
import { ACCENTS, Badge, Button, IconChip, ProgressBar } from './ui'
import { useUI } from './overlays'
import { useStore, stats, status, type Status } from '../lib/store'
import { cn, dueLabel, relTime } from '../lib/utils'
import type { Project } from '../types'

export function StatusBadge({ p }: { p: Project }) {
  const s = status(p)
  if (s === 'done') return <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-200">Completed</Badge>
  if (s === 'archived') return <Badge className="bg-zinc-100 text-zinc-600 ring-zinc-200">Archived</Badge>
  if (s === 'overdue') return <Badge className="bg-red-50 text-red-700 ring-red-200">{dueLabel(p.dueDate!)}</Badge>
  if (p.dueDate) return <Badge className="bg-white text-zinc-600 ring-zinc-200">{dueLabel(p.dueDate)}</Badge>
  return <Badge className="bg-white text-zinc-600 ring-zinc-200">In progress</Badge>
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-zinc-500">{description}</p>}
      </div>
      {actions}
    </header>
  )
}

function ProjectRow({ p }: { p: Project }) {
  const s = stats(p)
  return (
    <a href={`#/p/${p.id}`} className="group grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-3.5 transition-colors hover:bg-zinc-50 md:grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)_140px_120px_20px]">
      <div className="flex min-w-0 items-center gap-3">
        <IconChip accent={p.accent} icon={p.icon} />
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-zinc-900">{p.name}</div>
          <div className="truncate text-xs text-zinc-500">
            {p.workflowName}
            {p.owner && ` · ${p.owner}`}
          </div>
        </div>
      </div>
      <div className="hidden items-center gap-3 md:flex">
        <ProgressBar pct={s.pct} accent={p.accent} className="flex-1" />
        <span className="w-16 text-right text-xs tabular-nums text-zinc-500">
          {s.done}/{s.total}
        </span>
      </div>
      <div className="hidden md:block">
        <StatusBadge p={p} />
      </div>
      <div className="hidden text-xs text-zinc-500 md:block">{relTime(p.updatedAt)}</div>
      <div className="flex items-center gap-3 md:contents">
        <span className="text-xs tabular-nums text-zinc-500 md:hidden">{s.pct}%</span>
        <ChevronRight size={16} className="text-zinc-300 transition-colors group-hover:text-zinc-500" />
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
    { label: 'In progress', value: counts.active + counts.overdue },
    { label: 'Overdue', value: counts.overdue, warn: counts.overdue > 0 },
    { label: 'Completed', value: counts.done },
    { label: 'Steps checked (7 days)', value: counts.checked },
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <PageHeader
        title="Projects"
        description="Each project tracks one launch against its own copy of a workflow."
        actions={
          <Button variant="primary" onClick={() => ui.newProject()} className="hidden lg:inline-flex">
            <Plus size={15} /> New project
          </Button>
        }
      />

      <div className="mt-6 grid grid-cols-2 divide-x divide-zinc-200 overflow-hidden rounded-lg border border-zinc-200 bg-white lg:grid-cols-4 [&>*:nth-child(3)]:border-t lg:[&>*:nth-child(3)]:border-t-0 [&>*:nth-child(4)]:border-t lg:[&>*:nth-child(4)]:border-t-0">
        {tiles.map((t) => (
          <div key={t.label} className="border-zinc-200 px-5 py-4">
            <div className="text-xs font-medium text-zinc-500">{t.label}</div>
            <div className={cn('mt-1 text-2xl font-semibold tabular-nums', t.warn ? 'text-red-600' : 'text-zinc-900')}>{t.value}</div>
          </div>
        ))}
      </div>

      {state.projects.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Seg value={view} onChange={setView} options={[['open', 'Open'], ['done', 'Completed'], ['archived', 'Archived']]} />
              <select
                value={wf}
                onChange={(e) => setWf(e.target.value)}
                className="h-8 rounded-md border border-zinc-200 bg-white px-2.5 text-[13px] text-zinc-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              >
                <option value="all">All workflows</option>
                {state.workflows.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="relative block lg:w-64">
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search projects"
                className="h-8 w-full rounded-md border border-zinc-200 bg-white pl-8 pr-3 text-[13px] text-zinc-900 shadow-sm placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
            </label>
          </div>

          <div className="mt-3 overflow-hidden rounded-lg border border-zinc-200 bg-white">
            <div className="hidden grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)_140px_120px_20px] gap-4 border-b border-zinc-200 bg-zinc-50 px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500 md:grid">
              <span>Project</span>
              <span>Progress</span>
              <span>Status</span>
              <span>Updated</span>
              <span />
            </div>
            {list.length ? (
              <div className="divide-y divide-zinc-100">
                {list.map((p) => (
                  <ProjectRow key={p.id} p={p} />
                ))}
              </div>
            ) : (
              <div className="px-6 py-14 text-center text-sm text-zinc-500">No projects match these filters.</div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function EmptyState() {
  const { state } = useStore()
  const ui = useUI()
  return (
    <div className="mt-8">
      <h2 className="text-sm font-semibold text-zinc-900">Start a project</h2>
      <p className="mt-1 text-sm text-zinc-500">Choose a workflow. Its checklist is copied into the new project and every check is timestamped.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {state.workflows.map((w) => {
          const n = w.sections.reduce((a, s) => a + s.steps.length, 0)
          return (
            <button
              key={w.id}
              onClick={() => ui.newProject(w.id)}
              className="group rounded-lg border border-zinc-200 bg-white p-4 text-left shadow-sm transition-colors hover:border-zinc-300 hover:bg-zinc-50"
            >
              <div className="flex items-center gap-3">
                <IconChip accent={w.accent} icon={w.icon} />
                <div>
                  <div className="text-sm font-medium text-zinc-900">{w.name}</div>
                  <div className="text-xs text-zinc-500">
                    {w.sections.length} phases · {n} steps
                  </div>
                </div>
              </div>
              <p className="mt-3 line-clamp-2 text-[13px] text-zinc-500">{w.description}</p>
              <div className={cn('mt-3 text-[13px] font-medium', ACCENTS[w.accent].text)}>Create project →</div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-100/70 p-0.5">
      {options.map(([v, l]) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={cn(
            'h-7 rounded px-3 text-[13px] font-medium transition-colors',
            value === v ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-800',
          )}
        >
          {l}
        </button>
      ))}
    </div>
  )
}


