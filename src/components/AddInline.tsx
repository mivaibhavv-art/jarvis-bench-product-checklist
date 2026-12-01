import { useState } from 'react'
import { Plus } from 'lucide-react'
import { cn } from '../lib/utils'

/** "+ Add step" that turns into an input. Enter adds and keeps it open; Esc closes. */
export function AddInline({
  label,
  placeholder,
  onAdd,
  className,
}: {
  label: string
  placeholder: string
  onAdd: (v: string) => void
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [v, setV] = useState('')

  if (!open)
    return (
      <button
        onClick={() => setOpen(true)}
        className={cn(
          'flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-[13px] font-medium text-zinc-500 transition-all hover:bg-white/70 hover:text-brand-600',
          className,
        )}
      >
        <Plus size={14} />
        {label}
      </button>
    )

  return (
    <form
      className={cn('flex items-center gap-2 rounded-2xl border border-brand-300 bg-white px-3 py-1 shadow-glass ring-4 ring-brand-500/10', className)}
      onSubmit={(e) => {
        e.preventDefault()
        if (v.trim()) onAdd(v.trim())
        setV('')
      }}
    >
      <Plus size={14} className="shrink-0 text-zinc-400" />
      <input
        autoFocus
        value={v}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && (setOpen(false), setV(''))}
        onBlur={() => !v.trim() && setOpen(false)}
        placeholder={placeholder}
        className="h-9 flex-1 bg-transparent text-sm text-ink placeholder:text-zinc-400 focus:outline-none"
      />
      <span className="hidden text-[11px] text-zinc-400 sm:block">Enter to add · Esc to close</span>
    </form>
  )
}
