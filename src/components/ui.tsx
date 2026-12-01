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

export const ACCENTS: Record<
  Accent,
  { text: string; soft: string; ring: string; solid: string; grad: string; stroke: string; dot: string }
> = {
  violet: {
    text: 'text-violet-300',
    soft: 'bg-violet-500/10',
    ring: 'ring-violet-400/25',
    solid: 'bg-violet-500',
    grad: 'from-violet-500 to-fuchsia-500',
    stroke: '#a78bfa',
    dot: 'bg-violet-400',
  },
  rose: {
    text: 'text-rose-300',
    soft: 'bg-rose-500/10',
    ring: 'ring-rose-400/25',
    solid: 'bg-rose-500',
    grad: 'from-rose-500 to-orange-400',
    stroke: '#fb7185',
    dot: 'bg-rose-400',
  },
  emerald: {
    text: 'text-emerald-300',
    soft: 'bg-emerald-500/10',
    ring: 'ring-emerald-400/25',
    solid: 'bg-emerald-500',
    grad: 'from-emerald-500 to-teal-400',
    stroke: '#34d399',
    dot: 'bg-emerald-400',
  },
  sky: {
    text: 'text-sky-300',
    soft: 'bg-sky-500/10',
    ring: 'ring-sky-400/25',
    solid: 'bg-sky-500',
    grad: 'from-sky-500 to-indigo-500',
    stroke: '#38bdf8',
    dot: 'bg-sky-400',
  },
  amber: {
    text: 'text-amber-300',
    soft: 'bg-amber-500/10',
    ring: 'ring-amber-400/25',
    solid: 'bg-amber-500',
    grad: 'from-amber-500 to-yellow-400',
    stroke: '#fbbf24',
    dot: 'bg-amber-400',
  },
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
  const box = size === 'sm' ? 'h-7 w-7 rounded-lg' : size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-9 w-9 rounded-xl'
  const ic = size === 'sm' ? 14 : size === 'lg' ? 22 : 17
  return (
    <span className={cn('relative grid shrink-0 place-items-center bg-gradient-to-br text-white shadow-lg', a.grad, box)}>
      <span className="absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/20" />
      <I size={ic} strokeWidth={2.2} />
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
        'inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/60',
        size === 'sm' ? 'h-8 rounded-lg px-3 text-[13px]' : 'h-10 rounded-xl px-4 text-sm',
        variant === 'primary' &&
          'bg-white text-zinc-950 shadow-[0_1px_0_0_rgba(255,255,255,0.4)_inset,0_8px_24px_-8px_rgba(167,139,250,0.6)] hover:bg-zinc-100',
        variant === 'secondary' &&
          'bg-white/[0.06] text-zinc-200 ring-1 ring-inset ring-white/10 hover:bg-white/[0.1] hover:text-white',
        variant === 'ghost' && 'text-zinc-400 hover:bg-white/[0.06] hover:text-white',
        variant === 'danger' && 'bg-red-500/90 text-white hover:bg-red-500',
        className,
      )}
      {...rest}
    />
  )
})

export function IconButton({
  className,
  label,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(
        'grid h-8 w-8 place-items-center rounded-lg text-zinc-500 transition hover:bg-white/[0.07] hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/60',
        className,
      )}
      {...rest}
    />
  )
}

/* ---------- inputs ---------- */

const fieldCls =
  'w-full rounded-xl bg-white/[0.04] px-3.5 text-sm text-zinc-100 placeholder:text-zinc-500 ring-1 ring-inset ring-white/10 transition focus:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-violet-400/50 [color-scheme:dark]'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...rest },
  ref,
) {
  return <input ref={ref} className={cn(fieldCls, 'h-10', className)} {...rest} />
})

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...rest }, ref) {
    return <textarea ref={ref} className={cn(fieldCls, 'min-h-[84px] resize-y py-2.5', className)} {...rest} />
  },
)

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-[13px] font-medium text-zinc-300">
        {label}
        {hint && <span className="text-xs font-normal text-zinc-500">{hint}</span>}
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
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="animate-fade absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'animate-rise relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-zinc-900/95 shadow-2xl shadow-black/60 sm:rounded-3xl',
          width,
        )}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
        <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-6">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-white">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>}
          </div>
          <IconButton label="Close" onClick={onClose} className="-mr-2 -mt-1">
            <X size={18} />
          </IconButton>
        </div>
        <div className="overflow-y-auto px-6 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-white/[0.06] px-6 py-4">{footer}</div>}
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
            'animate-rise absolute top-full z-40 mt-1.5 min-w-[180px] overflow-hidden rounded-xl border border-white/10 bg-zinc-900/95 p-1 shadow-2xl shadow-black/50 backdrop-blur-xl',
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
                'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition',
                it.danger ? 'text-red-300 hover:bg-red-500/10' : 'text-zinc-300 hover:bg-white/[0.07] hover:text-white',
              )}
            >
              {it.icon && <it.icon size={15} />}
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------- progress ---------- */

export function ProgressRing({
  pct,
  size = 56,
  stroke = 5,
  color = '#a78bfa',
  children,
}: {
  pct: number
  size?: number
  stroke?: number
  color?: string
  children?: ReactNode
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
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
          style={{ transition: 'stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1)', filter: `drop-shadow(0 0 6px ${color}66)` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

export function ProgressBar({ pct, accent, className }: { pct: number; accent: Accent; className?: string }) {
  return (
    <div className={cn('h-1.5 overflow-hidden rounded-full bg-white/[0.07]', className)}>
      <div
        className={cn('h-full rounded-full bg-gradient-to-r transition-[width] duration-500 ease-out', ACCENTS[accent].grad)}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        className,
      )}
    >
      {children}
    </span>
  )
}
