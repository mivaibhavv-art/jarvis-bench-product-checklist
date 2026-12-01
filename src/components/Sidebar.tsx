import { useRef } from 'react'
import { CheckSquare, Download, FolderKanban, ListTree, Plus, Upload } from 'lucide-react'
import { ACCENTS, Button } from './ui'
import { useUI } from './overlays'
import { useStore, stats, status } from '../lib/store'
import { cn } from '../lib/utils'
import type { State } from '../types'

export function Logo() {
  return (
    <a href="#/" className="flex items-center gap-2.5">
      <span className="grid h-7 w-7 place-items-center rounded-md bg-zinc-900 text-white">
        <CheckSquare size={15} strokeWidth={2.2} />
      </span>
      <span className="text-[14px] font-semibold tracking-tight text-zinc-900">S2S Product Checklist</span>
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
    a.download = `s2s-checklist-backup-${new Date().toISOString().slice(0, 10)}.json`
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
        'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors',
        active ? 'bg-zinc-200/70 text-zinc-900' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900',
      )}
    >
      <I size={15} className={active ? 'text-zinc-900' : 'text-zinc-400'} />
      <span className="flex-1">{children}</span>
      {count !== undefined && <span className="text-xs tabular-nums text-zinc-400">{count}</span>}
    </a>
  )
}

const Heading = ({ children }: { children: string }) => (
  <div className="mb-1 px-2.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">{children}</div>
)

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
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-zinc-200 bg-zinc-50 lg:flex">
      <div className="flex h-14 items-center px-4">
        <Logo />
      </div>
      <div className="px-3">
        <Button variant="primary" size="sm" className="w-full" onClick={() => ui.newProject()}>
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
                'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] transition-colors',
                r0 === 'w' && r1 === w.id ? 'bg-zinc-200/70 text-zinc-900' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900',
              )}
            >
              <span className={cn('h-2 w-2 shrink-0 rounded-sm', ACCENTS[w.accent].dot)} />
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
                  'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] transition-colors',
                  r0 === 'p' && r1 === p.id ? 'bg-zinc-200/70 text-zinc-900' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900',
                )}
              >
                <span className="flex-1 truncate">{p.name}</span>
                <span className="text-[11px] tabular-nums text-zinc-400">{stats(p).pct}%</span>
              </a>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-zinc-200 p-3">
        <div className="mb-1 px-1 text-[11px] text-zinc-400">Data is stored in this browser</div>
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
    </aside>
  )
}

export function MobileBar({ route }: { route: string[] }) {
  const ui = useUI()
  const [r0] = route
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur lg:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <Logo />
        <Button variant="primary" size="sm" onClick={() => ui.newProject()}>
          <Plus size={15} /> New
        </Button>
      </div>
      <div className="flex gap-1 px-3 pb-2">
        {[
          { href: '#/', label: 'Projects', on: !r0 || r0 === 'p' },
          { href: '#/workflows', label: 'Workflows', on: r0 === 'workflows' || r0 === 'w' },
        ].map((t) => (
          <a
            key={t.href}
            href={t.href}
            className={cn('rounded-md px-3 py-1.5 text-[13px] font-medium', t.on ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-500')}
          >
            {t.label}
          </a>
        ))}
      </div>
    </header>
  )
}
