/**
 * Three-way merge of JSON documents.
 *
 * `base` is the last version both sides agreed on, `local` has this browser's
 * unsaved edits and `remote` is what is in the database now. Changes from both
 * sides are kept; for arrays of objects with an `id` (sections, steps, activity)
 * items are matched by id so two people checking different steps both survive.
 * If both sides changed the exact same value, the local edit wins.
 */

type J = unknown

const eq = (a: J, b: J) => JSON.stringify(a) === JSON.stringify(b)
const isObj = (v: J): v is Record<string, J> => !!v && typeof v === 'object' && !Array.isArray(v)
const hasIds = (a: J[]) => a.every((x) => isObj(x) && typeof x.id === 'string')

export function merge3<T>(base: T | undefined, local: T, remote: T): T {
  return mergeAny(base, local, remote) as T
}

function mergeAny(base: J, local: J, remote: J): J {
  if (eq(local, remote)) return local
  if (eq(base, local)) return remote
  if (eq(base, remote)) return local

  if (isObj(local) && isObj(remote)) {
    const b = isObj(base) ? base : {}
    const out: Record<string, J> = {}
    const keys = new Set([...Object.keys(b), ...Object.keys(local), ...Object.keys(remote)])
    for (const k of keys) {
      const v = mergeAny(b[k], local[k], remote[k])
      if (v !== undefined) out[k] = v
    }
    return out
  }

  if (Array.isArray(local) && Array.isArray(remote) && hasIds(local) && hasIds(remote)) {
    const b = Array.isArray(base) && hasIds(base) ? (base as Record<string, J>[]) : []
    const L = local as Record<string, J>[]
    const R = remote as Record<string, J>[]
    const bm = new Map(b.map((x) => [x.id as string, x]))
    const lm = new Map(L.map((x) => [x.id as string, x]))
    const rm = new Map(R.map((x) => [x.id as string, x]))
    const order = [...L.map((x) => x.id as string), ...R.map((x) => x.id as string).filter((id) => !lm.has(id))]
    const out: J[] = []
    for (const id of order) {
      const inB = bm.has(id)
      const l = lm.get(id)
      const r = rm.get(id)
      if (l && r) out.push(mergeAny(bm.get(id), l, r))
      else if (l) {
        // missing remotely: new here, or deleted there. Keep it if it's new or we changed it.
        if (!inB || !eq(bm.get(id), l)) out.push(l)
      } else if (r) {
        // missing locally: new there, or deleted here. Keep it if it's new or they changed it.
        if (!inB || !eq(bm.get(id), r)) out.push(r)
      }
    }
    // timelines stay newest-first
    if (out.length && out.every((x) => isObj(x) && typeof x.at === 'number'))
      (out as { at: number }[]).sort((a, b) => b.at - a.at)
    return out
  }

  return local
}
