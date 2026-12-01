import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Project, Workflow } from '../types'
import { normalizeProject } from './normalize'
export { normalizeProject }

// Publishable (anon) credentials. Safe to ship in the browser; table rules control access.
const SUPABASE_URL = 'https://vzeiytdsuiibgfxjdnqk.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_28zZ0Pb3N6hmWD-UWbizWA_KR3r8fKv'

export const cloud: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false },
        global: { fetch: (...args: Parameters<typeof fetch>) => fetch(...args) }, // resolve fetch per request
      })
    : null

const norm = (table: Table, d: Doc): Doc => (table === 'projects' ? normalizeProject(d as Project) : d)

export type Table = 'workflows' | 'projects'
type Doc = Workflow | Project

export async function fetchAll(): Promise<{ workflows: Workflow[]; projects: Project[] }> {
  if (!cloud) throw new Error('Cloud not configured')
  const [w, p] = await Promise.all([cloud.from('workflows').select('data'), cloud.from('projects').select('data')])
  if (w.error) throw w.error
  if (p.error) throw p.error
  return {
    workflows: (w.data ?? []).map((r) => r.data as Workflow).sort((a, b) => a.createdAt - b.createdAt),
    projects: (p.data ?? []).map((r) => normalizeProject(r.data as Project)),
  }
}

export async function upsert(table: Table, docs: Doc[]) {
  if (!cloud || !docs.length) return
  const { error } = await cloud
    .from(table)
    .upsert(docs.map((d) => ({ id: d.id, data: d, updated_at: new Date().toISOString() })))
  if (error) throw error
}

export async function remove(table: Table, ids: string[]) {
  if (!cloud || !ids.length) return
  const { error } = await cloud.from(table).delete().in('id', ids)
  if (error) throw error
}

/** Diffs two lists of documents by id. */
export function diff<T extends { id: string }>(prev: T[], next: T[]) {
  const before = new Map(prev.map((d) => [d.id, JSON.stringify(d)]))
  const changed = next.filter((d) => before.get(d.id) !== JSON.stringify(d))
  const nextIds = new Set(next.map((d) => d.id))
  const removed = prev.filter((d) => !nextIds.has(d.id)).map((d) => d.id)
  return { changed, removed }
}

export function subscribe(onChange: (table: Table, type: 'upsert' | 'delete', doc: Doc | { id: string }) => void) {
  if (!cloud) return () => {}
  const ch = cloud.channel('checklist-sync')
  for (const table of ['workflows', 'projects'] as Table[]) {
    ch.on('postgres_changes', { event: '*', schema: 'public', table }, (payload) => {
      if (payload.eventType === 'DELETE') onChange(table, 'delete', { id: (payload.old as { id: string }).id })
      else onChange(table, 'upsert', norm(table, (payload.new as { data: Doc }).data))
    })
  }
  ch.subscribe()
  return () => {
    cloud!.removeChannel(ch)
  }
}

export async function fetchByIds(table: Table, ids: string[]): Promise<Map<string, Doc>> {
  const out = new Map<string, Doc>()
  if (!cloud || !ids.length) return out
  const { data, error } = await cloud.from(table).select('id,data').in('id', ids)
  if (error) throw error
  for (const r of data ?? []) out.set(r.id as string, norm(table, r.data as Doc))
  return out
}
