import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
import { Cpu, FlaskConical, Layers, Mic, Rocket, Star, X, type LucideIcon } from 'lucide-react'
import type { Accent, IconKey } from '../types'
import { cn } from '../lib/utils'

/* ---------- accents & icons ---------- */

export const ACCENTS: Record<Accent, { text: string; soft: string; solid: string; stroke: string; dot: string }> = {
  violet: { text: 'text-indigo-700', soft: 'bg-indigo-50 ring-indigo-100', solid: 'bg-indigo-600', stroke: '#4f46e5', dot: 'bg-indigo-500' },
  rose: { text: 'text-rose-700', soft: 'bg-rose-50 ring-rose-100', solid: 'bg-rose-600', stroke: '#e11d48', dot: 'bg-rose-500' },
  emerald: { text: 'text-emerald-700', soft: 'bg-emerald-50 ring-emerald-100', solid: 'bg-emerald-600', stroke: '#059669', dot: 'bg-emerald-500' },
  sky: { text: 'text-sky-700', soft: 'bg-sky-50 ring-sky-100', solid: 'bg-sky-600', stroke: '#0284c7', dot: 'bg-sky-500' },
  amber: { text: 'text-amber-700', soft: 'bg-amber-50 ring-amber-100', solid: 'bg-amber-600', stroke: '#d97706', dot: 'bg-amber-500' },
}

export const ICONS: Record<IconKey, LucideIcon> = {
  cpu: Cpu,
  mic: Mic,
  star: Star,
  layers: Layers,
  rocket: Rocket,
  flask: FlaskConical,
}

export function IconChip({ accent, icon, size = 'md' }: { accent: Accent; icon: IconKey; size?: 'sm' | 'md' | 'lg' }) {
  const I = ICONS[icon] ?? Layers
  const a = ACCENTS[accent]
  const box = size === 'sm' ? 'h-6 w-6 rounded' : size === 'lg' ? 'h-10 w-10 rounded-lg' : 'h-8 w-8 rounded-md'
  const ic = size === 'sm' ? 13 : size === 'lg' ? 19 : 16
  return (
    <span className={cn('grid shrink-0 place-items-center ring-1 ring-inset', a.soft, a.text, box)}>
      <I size={ic} strokeWidth={2} />
    </span>
  )
}

/* ---------- button ---------- */

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
}

export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button(
  { variant = 'secondary', size = 'md', className, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1',
        size === 'sm' ? 'h-8 px-2.5 text-[13px]' : 'h-9 px-3.5 text-sm',
        variant === 'primary' && 'bg-zinc-900 text-white shadow-sm hover:bg-zinc-800',
        variant === 'secondary' && 'border border-zinc-200 bg-white text-zinc-700 shadow-sm hover:bg-zinc-50 hover:text-zinc-900',
        variant === 'ghost' && 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900',
        variant === 'danger' && 'bg-red-600 text-white shadow-sm hover:bg-red-700',
        className,
      )}
      {...rest}
    />
  )
})

export function IconButton({ className, label, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(
        'grid h-7 w-7 place-items-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20',
        className,
      )}
      {...rest}
    />
  )
}

/* ---------- inputs ---------- */

const fieldCls =
  'w-full rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-900 shadow-sm placeholder:text-zinc-400 transition focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cn(fieldCls, 'h-9', className)} {...rest} />
})

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, ...rest },
  ref,
) {
  return <textarea ref={ref} className={cn(fieldCls, 'min-h-[80px] resize-y py-2', className)} {...rest} />
})

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-[13px] font-medium text-zinc-700">
        {label}
        {hint && <span className="text-xs font-normal text-zinc-400">{hint}</span>}
      </span>
      {children}
    </label>
  )
}

/* ---------- modal ---------- */

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = 'max-w-lg',
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  subtitle?: ReactNode
  children: ReactNode
  footer?: ReactNode
  width?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="animate-fade absolute inset-0 bg-zinc-950/40" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'animate-enter relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-xl border border-zinc-200 bg-white shadow-xl sm:rounded-xl',
          width,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-100 px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold text-zinc-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-zinc-500">{subtitle}</p>}
          </div>
          <IconButton label="Close" onClick={onClose} className="-mr-1">
            <X size={16} />
          </IconButton>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-zinc-100 bg-zinc-50/60 px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

/* ---------- menu ---------- */

export function Menu({
  trigger,
  items,
  align = 'right',
}: {
  trigger: (open: boolean) => ReactNode
  items: { label: string; icon?: LucideIcon; onClick: () => void; danger?: boolean }[]
  align?: 'left' | 'right'
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const f = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', f)
    document.addEventListener('keydown', k)
    return () => {
      document.removeEventListener('mousedown', f)
      document.removeEventListener('keydown', k)
    }
  }, [open])
  return (
    <div className="relative" ref={ref}>
      <div onClick={() => setOpen((o) => !o)}>{trigger(open)}</div>
      {open && (
        <div
          className={cn(
            'animate-fade absolute top-full z-40 mt-1 min-w-[176px] rounded-lg border border-zinc-200 bg-white p-1 shadow-lg',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {items.map((it) => (
            <button
              key={it.label}
              onClick={() => {
                setOpen(false)
                it.onClick()
              }}
              className={cn(
                'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors',
                it.danger ? 'text-red-600 hover:bg-red-50' : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900',
              )}
            >
              {it.icon && <it.icon size={14} className={it.danger ? '' : 'text-zinc-400'} />}
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------- progress ---------- */

export function ProgressRing({ pct, size = 56, stroke = 5, color = '#18181b', children }: { pct: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#e4e4e7" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          style={{ transition: 'stroke-dashoffset .4s ease' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

export function ProgressBar({ pct, accent, className }: { pct: number; accent: Accent; className?: string }) {
  return (
    <div className={cn('h-1.5 overflow-hidden rounded-full bg-zinc-100', className)}>
      <div className={cn('h-full rounded-full transition-[width] duration-300', ACCENTS[accent].solid)} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset', className)}>{children}</span>
}
