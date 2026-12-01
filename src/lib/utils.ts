export const uid = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export const todayISO = () => {
  const d = new Date()
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10)
}

const parseISO = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const fmtDate = (iso?: string) => {
  if (!iso) return '—'
  const d = parseISO(iso)
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

export const fmtDateTime = (ts?: number) => {
  if (!ts) return '—'
  const d = new Date(ts)
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
    hour: 'numeric',
    minute: '2-digit',
  })
}

export const relTime = (ts: number) => {
  const s = Math.round((Date.now() - ts) / 1000)
  if (s < 45) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.round(h / 24)
  if (d < 7) return `${d}d ago`
  return fmtDateTime(ts)
}

/** Whole days from today until the ISO date (negative = past). */
export const daysUntil = (iso: string) => {
  const t = new Date()
  const today = new Date(t.getFullYear(), t.getMonth(), t.getDate())
  return Math.round((parseISO(iso).getTime() - today.getTime()) / 86400000)
}

export const dueLabel = (iso: string) => {
  const n = daysUntil(iso)
  if (n === 0) return 'Due today'
  if (n === 1) return 'Due tomorrow'
  if (n > 1) return `${n} days left`
  if (n === -1) return '1 day overdue'
  return `${-n} days overdue`
}

export const durationLabel = (from: number, to: number) => {
  const mins = Math.max(1, Math.round((to - from) / 60000))
  if (mins < 60) return `${mins} min`
  const h = Math.round(mins / 60)
  if (h < 48) return `${h} hr`
  return `${Math.round(h / 24)} days`
}
