import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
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

interface Store {
  state: State
  mutate: (fn: (draft: State) => void) => void
  replace: (s: State) => void
}

const Ctx = createContext<Store>(null!)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(load)

  const mutate = useCallback((fn: (d: State) => void) => {
    setState((prev) => {
      const next = structuredClone(prev)
      fn(next)
      return next
    })
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage full or blocked */
    }
  }, [state])

  return <Ctx.Provider value={{ state, mutate, replace: setState }}>{children}</Ctx.Provider>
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
