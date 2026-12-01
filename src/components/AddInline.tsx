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
          'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-zinc-500 transition hover:bg-white/[0.04] hover:text-zinc-200',
          className,
        )}
      >
        <span className="grid h-5 w-5 place-items-center rounded-md border border-dashed border-zinc-600">
          <Plus size={12} />
        </span>
        {label}
      </button>
    )

  return (
    <form
      className={cn('flex items-center gap-2.5 rounded-xl bg-white/[0.04] px-3 py-1.5 ring-1 ring-inset ring-violet-400/40', className)}
      onSubmit={(e) => {
        e.preventDefault()
        if (v.trim()) onAdd(v.trim())
        setV('')
      }}
    >
      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md border border-dashed border-zinc-500 text-zinc-400">
        <Plus size={12} />
      </span>
      <input
        autoFocus
        value={v}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && (setOpen(false), setV(''))}
        onBlur={() => !v.trim() && setOpen(false)}
        placeholder={placeholder}
        className="h-8 flex-1 bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
      />
      <span className="hidden text-[11px] text-zinc-500 sm:block">Enter ↵ to add · Esc to close</span>
    </form>
  )
}
