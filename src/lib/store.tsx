import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { cloud, diff, fetchAll, remove, subscribe, upsert } from './cloud'
import type { Activity, Project, State, Workflow } from '../types'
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
}

const Ctx = createContext<Store>(null!)
const MIGRATED_KEY = 'jarvis-bench:migrated'

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(load)
  const [sync, setSync] = useState<SyncStatus>(cloud ? 'loading' : 'local')
  const ready = useRef(!cloud)
  const synced = useRef<State>(state) // last state known to match the cloud
  const timer = useRef<number>()

  const mutate = useCallback((fn: (d: State) => void) => {
    setState((prev) => {
      const next = structuredClone(prev)
      fn(next)
      return next
    })
  }, [])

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
    ;(async () => {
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
        setSync('synced')
      } catch (e) {
        console.error(e)
        if (!cancelled) setSync('error')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // push local changes to the cloud (debounced)
  useEffect(() => {
    if (!cloud || !ready.current) return
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => {
      const base = synced.current
      const target = state
      const w = diff(base.workflows, target.workflows)
      const p = diff(base.projects, target.projects)
      if (!w.changed.length && !w.removed.length && !p.changed.length && !p.removed.length) return
      setSync('saving')
      try {
        await Promise.all([upsert('workflows', w.changed), upsert('projects', p.changed), remove('workflows', w.removed), remove('projects', p.removed)])
        synced.current = target
        setSync('synced')
      } catch (e) {
        console.error(e)
        setSync('error')
      }
    }, 350)
  }, [state])

  // live updates from other people
  useEffect(() => {
    if (!cloud) return
    return subscribe((table, type, doc) => {
      if (!ready.current) return
      const apply = (s: State): State => {
        const list = (table === 'workflows' ? s.workflows : s.projects) as { id: string }[]
        let nextList: { id: string }[]
        if (type === 'delete') nextList = list.filter((d) => d.id !== doc.id)
        else {
          const i = list.findIndex((d) => d.id === doc.id)
          if (i >= 0 && JSON.stringify(list[i]) === JSON.stringify(doc)) return s
          nextList = i >= 0 ? list.map((d) => (d.id === doc.id ? doc : d)) : [...list, doc]
        }
        return table === 'workflows' ? { ...s, workflows: nextList as Workflow[] } : { ...s, projects: nextList as Project[] }
      }
      synced.current = apply(synced.current)
      setState((s) => apply(s))
    })
  }, [])

  return <Ctx.Provider value={{ state, mutate, replace: setState, sync }}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

/* ---------- project helpers (operate on drafts) ---------- */

export const stats = (p: Project) => {
  let total = 0
  let done = 0
  for (const s of p.sections)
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

export const projectFromWorkflow = (
  w: Workflow,
  f: { id: string; name: string; owner: string; description: string; startDate?: string; dueDate?: string },
): Project => {
  const now = Date.now()
  return {
    ...f,
    workflowId: w.id,
    workflowName: w.name,
    accent: w.accent,
    icon: w.icon,
    createdAt: now,
    updatedAt: now,
    archived: false,
    sections: w.sections.map((s) => ({
      id: uid(),
      title: s.title,
      steps: s.steps.map((st) => ({ id: uid(), title: st.title, description: st.description, done: false })),
    })),
    activity: [{ id: uid(), at: now, type: 'created', text: `Project created from “${w.name}” workflow` }],
  }
}
