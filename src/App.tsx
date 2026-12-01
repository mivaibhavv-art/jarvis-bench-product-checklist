import { Dashboard } from './components/Dashboard'
import { ProjectView } from './components/ProjectView'
import { WorkflowEditor, WorkflowsView } from './components/Workflows'
import { MobileBar, Sidebar } from './components/Sidebar'
import { UIProvider } from './components/overlays'
import { StoreProvider, useStore } from './lib/store'
import { useRoute } from './lib/router'

function Shell() {
  const route = useRoute()
  const { sync, connectError } = useStore()
  if (sync === 'loading') return <Loading error={connectError} />
  const [r0, r1] = route
  const page =
    r0 === 'p' && r1 ? <ProjectView key={r1} id={r1} />
    : r0 === 'w' && r1 ? <WorkflowEditor key={r1} id={r1} />
    : r0 === 'workflows' ? <WorkflowsView />
    : <Dashboard />

  return (
    <div className="relative flex min-h-screen">
      <div className="ambient pointer-events-none fixed inset-0" />
      <Sidebar route={route} />
      <div className="relative min-w-0 flex-1">
        <MobileBar route={route} />
        <main className="pb-24">{page}</main>
      </div>
    </div>
  )
}

function Loading({ error }: { error: boolean }) {
  return (
    <div className="relative grid min-h-screen place-items-center">
      <div className="ambient pointer-events-none fixed inset-0" />
      <div className="relative flex items-center gap-3 rounded-full border border-white bg-white/70 px-5 py-3 text-sm text-zinc-600 shadow-glass backdrop-blur-xl">
        <span className={'h-4 w-4 animate-spin rounded-full border-2 ' + (error ? 'border-red-200 border-t-red-500' : 'border-brand-200 border-t-brand-500')} />
        {error ? 'Can’t reach the database. Retrying…' : 'Loading your checklists…'}
      </div>
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <UIProvider>
        <Shell />
      </UIProvider>
    </StoreProvider>
  )
}
