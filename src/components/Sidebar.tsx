import { useRef } from 'react'
import { CheckSquare, Download, FolderKanban, ListTree, Plus, Upload } from 'lucide-react'
import { ACCENTS, Button, ProgressRing } from './ui'
import { useUI } from './overlays'
import { useStore, stats, status } from '../lib/store'
import { cn } from '../lib/utils'
import type { State } from '../types'

export function Logo() {
  return (
    <a href="#/" className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-brand ring-1 ring-inset ring-white/25">
        <CheckSquare size={17} strokeWidth={2.2} />
      </span>
      <span className="leading-tight">
        <span className="block text-[14px] font-semibold tracking-tight text-ink">Jarvis Bench</span>
        <span className="block text-[12px] text-zinc-500">Product Checklist</span>
      </span>
    </a>
  )
}

function useBackup() {
  const { state, replace } = useStore()
  const ui = useUI()
  const fileRef = useRef<HTMLInputElement>(null)

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `jarvis-bench-checklist-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    ui.toast('Backup downloaded')
  }

  const importData = async (f: File) => {
    try {
      const s = JSON.parse(await f.text()) as State
      if (s?.version !== 1 || !Array.isArray(s.workflows) || !Array.isArray(s.projects)) throw new Error()
      const ok = await ui.confirm({
        title: 'Restore this backup?',
        body: `It contains ${s.projects.length} projects and ${s.workflows.length} workflows. All data currently in this browser will be replaced.`,
        confirm: 'Replace and restore',
        danger: true,
      })
      if (ok) {
        replace(s)
        ui.toast('Backup restored')
      }
    } catch {
      ui.toast('This file is not a valid checklist backup')
    }
  }

  const input = (
    <input
      ref={fileRef}
      type="file"
      accept="application/json,.json"
      hidden
      onChange={(e) => {
        const f = e.target.files?.[0]
        if (f) importData(f)
        e.target.value = ''
      }}
    />
  )
  return { exportData, pickImport: () => fileRef.current?.click(), input }
}

function NavLink({ href, active, icon: I, children, count }: { href: string; active: boolean; icon: typeof FolderKanban; children: string; count?: number }) {
  return (
    <a
      href={href}
      className={cn(
        'flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all',
        active ? 'bg-white text-ink shadow-glass' : 'text-zinc-600 hover:bg-white/60 hover:text-ink',
      )}
    >
      <I size={16} className={active ? 'text-brand-500' : 'text-zinc-400'} />
      <span className="flex-1">{children}</span>
      {count !== undefined && <span className="text-xs tabular-nums text-zinc-400">{count}</span>}
    </a>
  )
}

const Heading = ({ children }: { children: string }) => (
  <div className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-400">{children}</div>
)

function SyncBadge() {
  const { sync } = useStore()
  const map = {
    local: ['bg-zinc-400', 'Saved in this browser'],
    loading: ['bg-amber-400 animate-pulse', 'Connecting…'],
    synced: ['bg-emerald-500', 'Live · shared with your team'],
    saving: ['bg-brand-500 animate-pulse', 'Saving…'],
    error: ['bg-red-500', 'Offline · changes not saved'],
  } as const
  const [dot, label] = map[sync]
  return (
    <div className="mb-1.5 flex items-center gap-2 px-1 text-[11px] text-zinc-500">
      <span className={cn('h-1.5 w-1.5 rounded-full', dot)} />
      {label}
    </div>
  )
}

export function Sidebar({ route }: { route: string[] }) {
  const { state } = useStore()
  const ui = useUI()
  const backup = useBackup()
  const [r0, r1] = route
  const inProgress = state.projects
    .filter((p) => ['active', 'overdue'].includes(status(p)))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 8)

  return (
    <aside className="sticky top-0 hidden h-screen w-[272px] shrink-0 p-3 lg:block">
     <div className="glass flex h-full flex-col rounded-[22px]">
      <div className="flex h-16 items-center px-4 pt-1">
        <Logo />
      </div>
      <div className="px-3">
        <Button variant="primary" className="w-full" onClick={() => ui.newProject()}>
          <Plus size={15} /> New project
        </Button>
      </div>

      <nav className="mt-4 space-y-0.5 px-3">
        <NavLink href="#/" icon={FolderKanban} active={!r0 || r0 === 'p'} count={state.projects.filter((p) => !p.archived).length}>
          Projects
        </NavLink>
        <NavLink href="#/workflows" icon={ListTree} active={r0 === 'workflows' || r0 === 'w'} count={state.workflows.length}>
          Workflows
        </NavLink>
      </nav>

      <div className="mt-6 flex-1 space-y-6 overflow-y-auto px-3">
        <div>
          <Heading>Workflows</Heading>
          {state.workflows.map((w) => (
            <a
              key={w.id}
              href={`#/w/${w.id}`}
              className={cn(
                'flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-[13px] transition-all',
                r0 === 'w' && r1 === w.id ? 'bg-white text-ink shadow-glass' : 'text-zinc-600 hover:bg-white/60 hover:text-ink',
              )}
            >
              <span className={cn('h-2 w-2 shrink-0 rounded-full', ACCENTS[w.accent].dot)} />
              <span className="truncate">{w.name}</span>
            </a>
          ))}
        </div>

        {inProgress.length > 0 && (
          <div>
            <Heading>In progress</Heading>
            {inProgress.map((p) => (
              <a
                key={p.id}
                href={`#/p/${p.id}`}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-[13px] transition-all',
                  r0 === 'p' && r1 === p.id ? 'bg-white text-ink shadow-glass' : 'text-zinc-600 hover:bg-white/60 hover:text-ink',
                )}
              >
                <ProgressRing pct={stats(p).pct} size={16} stroke={2.5} color={ACCENTS[p.accent].stroke} />
                <span className="flex-1 truncate">{p.name}</span>
                <span className="text-[11px] tabular-nums text-zinc-400">{stats(p).pct}%</span>
              </a>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-black/[0.05] p-3">
        <SyncBadge />
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" className="flex-1" onClick={backup.exportData}>
            <Download size={14} /> Backup
          </Button>
          <Button variant="ghost" size="sm" className="flex-1" onClick={backup.pickImport}>
            <Upload size={14} /> Restore
          </Button>
        </div>
        {backup.input}
      </div>
     </div>
    </aside>
  )
}

export function MobileBar({ route }: { route: string[] }) {
  const ui = useUI()
  const [r0] = route
  return (
    <header className="sticky top-0 z-30 border-b border-white/80 bg-cream-50/75 backdrop-blur-xl lg:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <Logo />
        <Button variant="primary" size="sm" onClick={() => ui.newProject()}>
          <Plus size={15} /> New
        </Button>
      </div>
      <div className="flex items-center gap-1 px-3 pb-2">
        {[
          { href: '#/', label: 'Projects', on: !r0 || r0 === 'p' },
          { href: '#/workflows', label: 'Workflows', on: r0 === 'workflows' || r0 === 'w' },
        ].map((t) => (
          <a
            key={t.href}
            href={t.href}
            className={cn('rounded-full px-3.5 py-1.5 text-[13px] font-medium', t.on ? 'bg-white text-ink shadow-glass' : 'text-zinc-500')}
          >
            {t.label}
          </a>
        ))}
        <div className="ml-auto [&>div]:mb-0">
          <SyncBadge />
        </div>
      </div>
    </header>
  )
}
