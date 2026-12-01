import { useRef } from 'react'
import { Download, FolderKanban, Plus, Upload, Workflow as WorkflowIcon } from 'lucide-react'
import { Button, IconChip, ProgressRing, ACCENTS } from './ui'
import { useUI } from './overlays'
import { useStore, stats, status } from '../lib/store'
import { cn } from '../lib/utils'
import type { State } from '../types'

export function Logo() {
  return (
    <a href="#/" className="flex items-center gap-2.5">
      <span className="relative grid h-8 w-8 place-items-center rounded-[10px] bg-gradient-to-br from-violet-500 via-fuchsia-500 to-orange-400 shadow-lg shadow-fuchsia-500/30">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="white" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className="block text-[15px] font-semibold tracking-tight text-white">Preflight</span>
        <span className="block text-[11px] text-zinc-500">S2S launch checklists</span>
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
    a.download = `preflight-backup-${new Date().toISOString().slice(0, 10)}.json`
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
        body: `It has ${s.projects.length} projects and ${s.workflows.length} workflows. Everything currently in this browser will be replaced.`,
        confirm: 'Replace & restore',
        danger: true,
      })
      if (ok) {
        replace(s)
        ui.toast('Backup restored')
      }
    } catch {
      ui.toast('That file is not a Preflight backup')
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

const NavLink = ({ href, active, icon: I, children, count }: { href: string; active: boolean; icon: typeof FolderKanban; children: string; count?: number }) => (
  <a
    href={href}
    className={cn(
      'group flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition',
      active ? 'bg-white/[0.08] text-white' : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100',
    )}
  >
    <I size={17} className={active ? 'text-violet-300' : 'text-zinc-500 group-hover:text-zinc-300'} />
    <span className="flex-1">{children}</span>
    {count !== undefined && <span className="text-xs tabular-nums text-zinc-500">{count}</span>}
  </a>
)

export function Sidebar({ route }: { route: string[] }) {
  const { state } = useStore()
  const ui = useUI()
  const backup = useBackup()
  const [r0, r1] = route
  const inProgress = state.projects
    .filter((p) => ['active', 'overdue'].includes(status(p)))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 6)

  return (
    <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col border-r border-white/[0.06] bg-zinc-950/70 backdrop-blur-xl lg:flex">
      <div className="px-5 pb-5 pt-6">
        <Logo />
      </div>
      <div className="px-3">
        <Button variant="primary" className="w-full" onClick={() => ui.newProject()}>
          <Plus size={16} strokeWidth={2.5} /> New project
        </Button>
      </div>

      <nav className="mt-5 space-y-0.5 px-3">
        <NavLink href="#/" icon={FolderKanban} active={!r0 || r0 === 'p'} count={state.projects.filter((p) => !p.archived).length}>
          Projects
        </NavLink>
        <NavLink href="#/workflows" icon={WorkflowIcon} active={r0 === 'workflows' || r0 === 'w'} count={state.workflows.length}>
          Workflows
        </NavLink>
      </nav>

      <div className="mt-7 flex-1 overflow-y-auto px-3">
        <div className="mb-2 px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-500">Workflows</div>
        <div className="space-y-0.5">
          {state.workflows.map((w) => (
            <a
              key={w.id}
              href={`#/w/${w.id}`}
              className={cn(
                'flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-[13px] transition',
                r0 === 'w' && r1 === w.id ? 'bg-white/[0.06] text-white' : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100',
              )}
            >
              <span className={cn('h-2 w-2 rounded-full', ACCENTS[w.accent].dot)} />
              <span className="truncate">{w.name}</span>
            </a>
          ))}
        </div>

        {inProgress.length > 0 && (
          <>
            <div className="mb-2 mt-7 px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-500">In progress</div>
            <div className="space-y-0.5">
              {inProgress.map((p) => {
                const s = stats(p)
                return (
                  <a
                    key={p.id}
                    href={`#/p/${p.id}`}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[13px] transition',
                      r0 === 'p' && r1 === p.id ? 'bg-white/[0.06] text-white' : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100',
                    )}
                  >
                    <ProgressRing pct={s.pct} size={20} stroke={2.5} color={ACCENTS[p.accent].stroke} />
                    <span className="flex-1 truncate">{p.name}</span>
                    <span className="text-[11px] tabular-nums text-zinc-500">{s.pct}%</span>
                  </a>
                )
              })}
            </div>
          </>
        )}
      </div>

      <div className="border-t border-white/[0.06] p-3">
        <div className="mb-1 px-3 text-[11px] text-zinc-500">Saved in this browser</div>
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
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-zinc-950/80 backdrop-blur-xl lg:hidden">
      <div className="flex items-center justify-between px-4 py-3">
        <Logo />
        <Button variant="primary" size="sm" onClick={() => ui.newProject()}>
          <Plus size={15} strokeWidth={2.5} /> New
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
            className={cn('rounded-lg px-3 py-1.5 text-sm', t.on ? 'bg-white/[0.08] text-white' : 'text-zinc-400')}
          >
            {t.label}
          </a>
        ))}
      </div>
    </header>
  )
}

export { IconChip }
