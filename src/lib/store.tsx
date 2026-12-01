import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { cloud, diff, fetchAll, fetchByIds, normalizeProject, remove, subscribe, upsert } from './cloud'
import { merge3 } from './merge'
import type { Activity, Project, ProjectStage, State, Workflow } from '../types'
import { makeSeed } from './seed'
import { uid } from './utils'

const KEY = 's2s-checklist:v1'
const LEGACY_KEY = 'preflight:v1'

function load(): State {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY)
    if (raw) {
      const s = JSON.parse(raw)
      if (s && s.version === 1 && Array.isArray(s.workflows) && Array.isArray(s.projects)) {
        for (const w of s.workflows)
          if (typeof w.description === 'string' && w.description.includes('TTS'))
            w.description = 'Integrate a new speech-to-speech model, from access to launch.'
        s.projects = s.projects.map(normalizeProject)
        return s
      }
    }
  } catch {
    /* ignore */
  }
  return makeSeed()
}

export type SyncStatus = 'local' | 'loading' | 'synced' | 'saving' | 'error'

interface Store {
  state: State
  mutate: (fn: (draft: State) => void) => void
  replace: (s: State) => void
  sync: SyncStatus
  connectError: boolean
}

const Ctx = createContext<Store>(null!)
const MIGRATED_KEY = 'jarvis-bench:migrated'

type Doc = Workflow | Project
type Tbl = 'workflows' | 'projects'
const TABLES: Tbl[] = ['workflows', 'projects']
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const getDoc = (s: State, t: Tbl, id: string) => (s[t] as Doc[]).find((d) => d.id === id)
function putDoc(s: State, t: Tbl, id: string, doc: Doc | undefined): State {
  const list = s[t] as Doc[]
  const i = list.findIndex((d) => d.id === id)
  let next: Doc[]
  if (!doc) next = i < 0 ? list : list.filter((d) => d.id !== id)
  else if (i < 0) next = [...list, doc]
  else if (same(list[i], doc)) return s
  else next = list.map((d) => (d.id === id ? doc : d))
  return next === list ? s : { ...s, [t]: next }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(load)
  const [sync, setSync] = useState<SyncStatus>(cloud ? 'loading' : 'local')
  const [connectError, setConnectError] = useState(false)
  const ready = useRef(!cloud)
  const stateRef = useRef(state)
  const synced = useRef<State>(state) // per document: last version known to be in the cloud
  const timer = useRef<number>()
  const pushing = useRef(false)
  const dirty = useRef(false)
  const failing = useRef(false)

  stateRef.current = state

  const mutate = useCallback((fn: (d: State) => void) => {
    setState((prev) => {
      const next = structuredClone(prev)
      fn(next)
      return next
    })
  }, [])

  const pending = useCallback(() => {
    const cur = stateRef.current
    return TABLES.some((t) => {
      const d = diff(synced.current[t] as Doc[], cur[t] as Doc[])
      return d.changed.length > 0 || d.removed.length > 0
    })
  }, [])

  /** Apply a document coming from the cloud, keeping any unsaved local edits to it. */
  const applyRemote = useCallback((t: Tbl, id: string, remote: Doc | undefined) => {
    const base = getDoc(synced.current, t, id)
    synced.current = putDoc(synced.current, t, id, remote)
    setState((s) => {
      const local = getDoc(s, t, id)
      const localDirty = !same(base, local)
      if (!localDirty) return putDoc(s, t, id, remote)
      if (!local) return remote && base ? s : putDoc(s, t, id, remote) // we deleted it; they didn't change it
      if (!remote) return s // they deleted it, we changed it: keep ours (it will be saved again)
      return putDoc(s, t, id, merge3(base, local, remote))
    })
  }, [])

  const flush = useCallback(async () => {
    if (!cloud || !ready.current) return
    if (pushing.current) {
      dirty.current = true
      return
    }
    pushing.current = true
    dirty.current = false
    const slow = window.setTimeout(() => setSync('error'), 5000) // network is struggling: say so
    try {
      const cur = stateRef.current
      const work = TABLES.map((t) => ({ t, ...diff(synced.current[t] as Doc[], cur[t] as Doc[]) }))
      if (work.every((w) => !w.changed.length && !w.removed.length)) {
        setSync('synced')
        return
      }
      if (!failing.current) setSync('saving')
      for (const { t, changed, removed } of work) {
        if (changed.length) {
          const remote = await fetchByIds(t, changed.map((d) => d.id))
          const out = changed.map((local) => {
            const base = getDoc(synced.current, t, local.id)
            const r = remote.get(local.id)
            return r && base && !same(r, base) ? merge3(base, local, r) : local
          })
          await upsert(t, out)
          for (const doc of out) {
            const local = changed.find((d) => d.id === doc.id)!
            synced.current = putDoc(synced.current, t, doc.id, doc)
            if (!same(doc, local))
              setState((s) => {
                const now = getDoc(s, t, doc.id)
                return putDoc(s, t, doc.id, now && !same(now, local) ? merge3(local, now, doc) : doc)
              })
          }
        }
        if (removed.length) {
          await remove(t, removed)
          for (const id of removed) synced.current = putDoc(synced.current, t, id, undefined)
        }
      }
      failing.current = false
      setSync(pending() ? 'saving' : 'synced')
    } catch (e) {
      console.error(e)
      failing.current = true
      setSync('error')
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => flush(), 4000) // keep retrying until it saves
    } finally {
      window.clearTimeout(slow)
      pushing.current = false
      if (!failing.current && (dirty.current || pending())) {
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => flush(), 300)
      }
    }
  }, [pending])

  /** Pull everything from the cloud and merge it in (after sleep, reconnect, etc). */
  const resync = useCallback(async () => {
    if (!cloud || !ready.current) return
    try {
      const remote = await fetchAll()
      for (const t of TABLES) {
        const rlist = remote[t] as Doc[]
        const ids = new Set([...(synced.current[t] as Doc[]).map((d) => d.id), ...rlist.map((d) => d.id)])
        for (const id of ids) {
          const r = rlist.find((d) => d.id === id)
          if (!same(getDoc(synced.current, t, id), r)) applyRemote(t, id, r)
        }
      }
      flush()
    } catch (e) {
      console.error(e)
      setSync('error')
    }
  }, [applyRemote, flush])

  // local cache
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage full or blocked */
    }
  }, [state])

  // initial load from cloud (+ one-time upload of this browser's data)
  useEffect(() => {
    if (!cloud) return
    let cancelled = false
    const start = async () => {
      try {
        const local = load()
        const remote = await fetchAll()
        let migrated = false
        try {
          migrated = localStorage.getItem(MIGRATED_KEY) === '1'
        } catch {
          /* ignore */
        }
        const next: State = { version: 1, workflows: remote.workflows, projects: remote.projects }
        if (!remote.workflows.length) {
          next.workflows = local.workflows
          await upsert('workflows', local.workflows)
        }
        if (!migrated) {
          const have = new Set(remote.projects.map((p) => p.id))
          const extra = local.projects.filter((p) => !have.has(p.id))
          if (extra.length) {
            await upsert('projects', extra)
            next.projects = [...remote.projects, ...extra]
          }
          try {
            localStorage.setItem(MIGRATED_KEY, '1')
          } catch {
            /* ignore */
          }
        }
        if (cancelled) return
        synced.current = next
        ready.current = true
        setState(next)
        setConnectError(false)
        setSync('synced')
      } catch (e) {
        console.error(e)
        if (!cancelled) {
          setConnectError(true) // stay on the loading screen so nothing is edited before data arrives
          window.setTimeout(start, 4000)
        }
      }
    }
    start()
    return () => {
      cancelled = true
    }
  }, [])

  // save local changes (debounced)
  useEffect(() => {
    if (!cloud || !ready.current) return
    if (!pending()) return
    if (failing.current) return // the retry loop will pick this change up
    setSync('saving')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => flush(), 300)
  }, [state, flush, pending])

  // live updates from other people
  useEffect(() => {
    if (!cloud) return
    return subscribe((table, type, doc) => {
      if (!ready.current) return
      applyRemote(table, doc.id, type === 'delete' ? undefined : (doc as Doc))
    })
  }, [applyRemote])

  // catch up after the laptop sleeps or the network comes back; warn before closing with unsaved changes
  useEffect(() => {
    if (!cloud) return
    const onVisible = () => document.visibilityState === 'visible' && resync()
    const onOnline = () => resync()
    const onLeave = (e: BeforeUnloadEvent) => {
      if (pending() || pushing.current) {
        flush()
        e.preventDefault()
        e.returnValue = ''
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    window.addEventListener('beforeunload', onLeave)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('beforeunload', onLeave)
    }
  }, [flush, pending, resync])

  return <Ctx.Provider value={{ state, mutate, replace: setState, sync, connectError }}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

/* ---------- project helpers (operate on drafts) ---------- */

export const stats = (p: Project) => {
  let total = 0
  let done = 0
  for (const s of sectionsOf(p))
    for (const st of s.steps) {
      total++
      if (st.done) done++
    }
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 }
}

export type Status = 'done' | 'overdue' | 'active' | 'archived'

export const status = (p: Project): Status => {
  if (p.archived) return 'archived'
  if (p.completedAt) return 'done'
  if (p.dueDate) {
    const [y, m, d] = p.dueDate.split('-').map(Number)
    const due = new Date(y, m - 1, d, 23, 59, 59).getTime()
    if (Date.now() > due) return 'overdue'
  }
  return 'active'
}

export const log = (p: Project, type: Activity['type'], text: string) => {
  p.activity.unshift({ id: uid(), at: Date.now(), type, text })
  p.updatedAt = Date.now()
}

/** Re-evaluates completion after any change to steps. */
export const syncCompletion = (p: Project) => {
  const { total, done } = stats(p)
  if (total > 0 && done === total && !p.completedAt) {
    p.completedAt = Date.now()
    log(p, 'completed', 'All steps checked. Project complete.')
  } else if (p.completedAt && done < total) {
    p.completedAt = undefined
    log(p, 'reopened', 'Project reopened')
  }
}

export const sectionsOf = (p: Project) => p.stages.flatMap((s) => s.sections)

export const stageStats = (st: ProjectStage) => {
  let total = 0
  let done = 0
  for (const s of st.sections) for (const x of s.steps) (total++, x.done && done++)
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 }
}

export const stageFromWorkflow = (w: Workflow): ProjectStage => ({
  id: uid(),
  workflowId: w.id,
  name: w.name,
  accent: w.accent,
  icon: w.icon,
  sections: w.sections.map((s) => ({
    id: uid(),
    title: s.title,
    steps: s.steps.map((st) => ({ id: uid(), title: st.title, description: st.description, done: false })),
  })),
})

/** A new project with every given workflow copied in as a stage, in order. */
export const projectFromWorkflows = (
  ws: Workflow[],
  f: { id: string; name: string; owner: string; description: string; startDate?: string; dueDate?: string },
): Project => {
  const now = Date.now()
  return {
    ...f,
    accent: 'violet',
    icon: 'layers',
    createdAt: now,
    updatedAt: now,
    archived: false,
    stages: ws.map(stageFromWorkflow),
    activity: [{ id: uid(), at: now, type: 'created', text: `Project created with ${ws.length} stage${ws.length === 1 ? '' : 's'}: ${ws.map((w) => w.name).join(', ')}` }],
  }
}
