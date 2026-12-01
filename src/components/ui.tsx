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
import { Cpu, FlaskConical, Layers, Mic, Rocket, Star, Trophy, X, type LucideIcon } from 'lucide-react'
import type { Accent, IconKey } from '../types'
import { cn } from '../lib/utils'

/* ---------- accents & icons ---------- */

/** Workflow accents, kept inside a white / ink / brand-blue palette. Keys are stored in data, so names stay. */
export const ACCENTS: Record<Accent, { text: string; soft: string; solid: string; stroke: string; dot: string; bar: string }> = {
  violet: { text: 'text-brand-600', soft: 'bg-brand-50 text-brand-600 ring-brand-100', solid: 'bg-brand-500', stroke: '#2f5bff', dot: 'bg-brand-500', bar: 'from-brand-400 to-brand-600' },
  rose: { text: 'text-ink', soft: 'bg-ink text-white ring-ink', solid: 'bg-ink', stroke: '#0b0b0f', dot: 'bg-ink', bar: 'from-zinc-600 to-ink' },
  emerald: { text: 'text-sky-600', soft: 'bg-sky-50 text-sky-600 ring-sky-100', solid: 'bg-sky-500', stroke: '#0ea5e9', dot: 'bg-sky-500', bar: 'from-sky-400 to-sky-600' },
  sky: { text: 'text-indigo-600', soft: 'bg-indigo-50 text-indigo-600 ring-indigo-100', solid: 'bg-indigo-500', stroke: '#6366f1', dot: 'bg-indigo-500', bar: 'from-indigo-400 to-indigo-600' },
  amber: { text: 'text-amber-600', soft: 'bg-amber-50 text-amber-600 ring-amber-100', solid: 'bg-amber-500', stroke: '#f59e0b', dot: 'bg-amber-500', bar: 'from-amber-400 to-amber-600' },
}

export const ICONS: Record<IconKey, LucideIcon> = {
  cpu: Cpu,
  mic: Mic,
  star: Star,
  layers: Layers,
  rocket: Rocket,
  flask: FlaskConical,
  trophy: Trophy,
}

export function IconChip({ accent, icon, size = 'md' }: { accent: Accent; icon: IconKey; size?: 'sm' | 'md' | 'lg' }) {
  const I = ICONS[icon] ?? Layers
  const a = ACCENTS[accent]
  const box = size === 'sm' ? 'h-7 w-7 rounded-lg' : size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-9 w-9 rounded-xl'
  const ic = size === 'sm' ? 14 : size === 'lg' ? 21 : 17
  return (
    <span className={cn('grid shrink-0 place-items-center shadow-sm ring-1 ring-inset', a.soft, box)}>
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
        'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-all duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-cream-100',
        size === 'sm' ? 'h-8 px-3.5 text-[13px]' : 'h-10 px-5 text-sm',
        variant === 'primary' && 'bg-ink text-white shadow-[0_1px_0_0_rgba(255,255,255,0.15)_inset,0_8px_20px_-8px_rgba(11,11,15,0.6)] hover:bg-zinc-800',
        variant === 'secondary' && 'border border-white bg-white/75 text-zinc-800 shadow-glass backdrop-blur hover:bg-white',
        variant === 'ghost' && 'text-zinc-600 hover:bg-white/70 hover:text-ink',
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
        'grid h-8 w-8 place-items-center rounded-full text-zinc-400 transition-colors hover:bg-white hover:text-ink hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40',
        className,
      )}
      {...rest}
    />
  )
}

/* ---------- inputs ---------- */

const fieldCls =
  'w-full rounded-xl border border-black/[0.08] bg-white/90 px-3.5 text-sm text-ink shadow-sm placeholder:text-zinc-400 transition focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/15'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cn(fieldCls, 'h-10', className)} {...rest} />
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
      <span className="mb-1.5 flex items-baseline justify-between text-[13px] font-medium text-zinc-800">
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
      <div className="animate-fade absolute inset-0 bg-ink/25 backdrop-blur-[3px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'animate-enter relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-white bg-cream-50/95 shadow-[0_30px_80px_-20px_rgba(11,11,15,0.35)] backdrop-blur-2xl sm:rounded-3xl',
          width,
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 pb-1 pt-6">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-ink">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-zinc-500">{subtitle}</p>}
          </div>
          <IconButton label="Close" onClick={onClose} className="-mr-1">
            <X size={16} />
          </IconButton>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-black/[0.05] bg-white/60 px-6 py-4">{footer}</div>}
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
            'animate-enter absolute top-full z-40 mt-2 min-w-[190px] rounded-2xl border border-white bg-white/90 p-1.5 shadow-lift backdrop-blur-xl',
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
                'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] transition-colors',
                it.danger ? 'text-red-600 hover:bg-red-50' : 'text-zinc-700 hover:bg-brand-50 hover:text-ink',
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

export function ProgressRing({ pct, size = 56, stroke = 5, color = '#2f5bff', children }: { pct: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(11,11,15,0.07)" strokeWidth={stroke} fill="none" />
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
          style={{ transition: 'stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

export function ProgressBar({ pct, accent, className }: { pct: number; accent: Accent; className?: string }) {
  return (
    <div className={cn('h-1.5 overflow-hidden rounded-full bg-black/[0.06]', className)}>
      <div className={cn('h-full rounded-full bg-gradient-to-r transition-[width] duration-500 ease-out', ACCENTS[accent].bar)} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', className)}>{children}</span>
}
