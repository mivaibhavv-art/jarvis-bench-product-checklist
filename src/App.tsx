import { Dashboard } from './components/Dashboard'
import { ProjectView } from './components/ProjectView'
import { WorkflowEditor, WorkflowsView } from './components/Workflows'
import { MobileBar, Sidebar } from './components/Sidebar'
import { UIProvider } from './components/overlays'
import { StoreProvider } from './lib/store'
import { useRoute } from './lib/router'

function Shell() {
  const route = useRoute()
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

export default function App() {
  return (
    <StoreProvider>
      <UIProvider>
        <Shell />
      </UIProvider>
    </StoreProvider>
  )
}
