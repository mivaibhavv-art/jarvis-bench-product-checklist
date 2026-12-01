import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Check, CheckCircle2 } from 'lucide-react'
import { Button, Field, IconChip, Input, Modal, Textarea } from './ui'
import { useStore, projectFromWorkflows } from '../lib/store'
import { go } from '../lib/router'
import { cn, todayISO, uid } from '../lib/utils'
import type { Project } from '../types'

/* ---------- context ---------- */

interface ConfirmOpts {
  title: string
  body?: string
  confirm?: string
  danger?: boolean
}

interface UI {
  newProject: () => void
  editProject: (p: Project) => void
  confirm: (o: ConfirmOpts) => Promise<boolean>
  toast: (msg: string) => void
}

const Ctx = createContext<UI>(null!)
export const useUI = () => useContext(Ctx)

export function UIProvider({ children }: { children: ReactNode }) {
  const [projModal, setProjModal] = useState<{ project?: Project } | null>(null)
  const [conf, setConf] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null)
  const [toasts, setToasts] = useState<{ id: string; msg: string }[]>([])

  const toast = useCallback((msg: string) => {
    const id = uid()
    setToasts((t) => [...t, { id, msg }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600)
  }, [])

  const confirm = useCallback(
    (o: ConfirmOpts) => new Promise<boolean>((resolve) => setConf({ ...o, resolve })),
    [],
  )

  const closeConf = (v: boolean) => {
    conf?.resolve(v)
    setConf(null)
  }

  const ui: UI = {
    newProject: () => setProjModal({}),
    editProject: (project) => setProjModal({ project }),
    confirm,
    toast,
  }

  return (
    <Ctx.Provider value={ui}>
      {children}

      {projModal && (
        <ProjectModal
          project={projModal.project}
          onClose={() => setProjModal(null)}
          toast={toast}
        />
      )}

      <Modal
        open={!!conf}
        onClose={() => closeConf(false)}
        title={conf?.title}
        width="max-w-md"
        footer={
          <>
            <Button variant="ghost" onClick={() => closeConf(false)}>
              Cancel
            </Button>
            <Button variant={conf?.danger ? 'danger' : 'primary'} onClick={() => closeConf(true)} autoFocus>
              {conf?.confirm ?? 'Confirm'}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-zinc-600">{conf?.body}</p>
      </Modal>

      <div className="pointer-events-none fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-enter flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13px] text-white shadow-[0_12px_30px_-10px_rgba(11,11,15,0.6)]"
          >
            <CheckCircle2 size={15} className="text-emerald-400" />
            {t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}

/* ---------- new / edit project ---------- */

function ProjectModal({
  project,
  onClose,
  toast,
}: {
  project?: Project
  onClose: () => void
  toast: (m: string) => void
}) {
  const { state, mutate } = useStore()
  const editing = !!project
  const [picked, setPicked] = useState<string[]>(() => state.workflows.map((w) => w.id))
  const [name, setName] = useState(project?.name ?? '')
  const [owner, setOwner] = useState(project?.owner ?? '')
  const [description, setDescription] = useState(project?.description ?? '')
  const [startDate, setStartDate] = useState(project?.startDate ?? todayISO())
  const [dueDate, setDueDate] = useState(project?.dueDate ?? '')
  const nameRef = useRef<HTMLInputElement>(null)

  const chosen = state.workflows.filter((w) => picked.includes(w.id))
  const stepCount = chosen.reduce((n, w) => n + w.sections.reduce((a, s) => a + s.steps.length, 0), 0)
  const valid = name.trim() && (editing || chosen.length > 0) && (!dueDate || !startDate || dueDate >= startDate)

  const submit = () => {
    if (!valid) return
    const fields = {
      name: name.trim(),
      owner: owner.trim(),
      description: description.trim(),
      startDate: startDate || undefined,
      dueDate: dueDate || undefined,
    }
    if (editing) {
      mutate((s) => {
        const p = s.projects.find((x) => x.id === project!.id)
        if (!p) return
        Object.assign(p, fields)
        p.activity.unshift({ id: uid(), at: Date.now(), type: 'edited', text: 'Project details updated' })
        p.updatedAt = Date.now()
      })
      toast('Project updated')
    } else {
      const id = uid()
      mutate((s) => {
        const ws = s.workflows.filter((w) => picked.includes(w.id))
        if (ws.length) s.projects.unshift(projectFromWorkflows(ws, { id, ...fields }))
      })
      toast(`“${fields.name}” created`)
      go(`/p/${id}`)
    }
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      width="max-w-xl"
      title={editing ? 'Edit project' : 'New project'}
      subtitle={
        editing
          ? 'Update the name, owner and timeline.'
          : 'Each workflow is copied in as a stage, so the whole launch lives in one project.'
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!valid} onClick={submit}>
            {editing ? 'Save changes' : `Create project${stepCount ? ` · ${stepCount} steps` : ''}`}
          </Button>
        </>
      }
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        {!editing && (
          <div>
            <div className="mb-1.5 flex items-baseline justify-between text-[13px]">
              <span className="font-medium text-zinc-700">Stages</span>
              <span className="text-xs text-zinc-400">In this order. Untick any this project doesn’t need.</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {state.workflows.map((w, i) => {
                const on = picked.includes(w.id)
                const n = w.sections.reduce((a, s) => a + s.steps.length, 0)
                return (
                  <button
                    type="button"
                    key={w.id}
                    onClick={() => setPicked((cur) => (on ? cur.filter((x) => x !== w.id) : state.workflows.filter((x) => x.id === w.id || cur.includes(x.id)).map((x) => x.id)))}
                    className={cn(
                      'relative flex items-center gap-2.5 rounded-2xl border py-3 pl-3 pr-8 text-left transition-all',
                      on ? 'border-brand-400 bg-white shadow-glass ring-4 ring-brand-500/10' : 'border-white bg-white/40 opacity-60 hover:bg-white hover:opacity-100',
                    )}
                  >
                    <IconChip accent={w.accent} icon={w.icon} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-ink">
                        <span className="tabular-nums text-zinc-400">{i + 1}.</span> {w.name}
                      </div>
                      <div className="text-xs text-zinc-500">{n} steps</div>
                    </div>
                    <span className={cn('absolute right-2.5 top-1/2 grid h-4 w-4 -translate-y-1/2 place-items-center rounded-full', on ? 'bg-brand-500 text-white' : 'border border-black/15 bg-white')}>
                      {on && <Check size={10} strokeWidth={3} />}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <Field label="Project name">
          <Input
            ref={nameRef}
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Qwen3 Omni"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Start date">
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </Field>
          <Field label="Target date" hint="optional">
            <Input type="date" value={dueDate} min={startDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
        </div>

        <Field label="Owner" hint="optional">
          <Input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Who is driving this?" />
        </Field>

        <Field label="Notes" hint="optional">
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Links, context, repo / folder name…"
          />
        </Field>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}

/* ---------- step editor ---------- */

export interface StepDraft {
  title: string
  description?: string
  dueDate?: string
  note?: string
}

export function StepModal({
  initial,
  withProjectFields,
  onSave,
  onClose,
  heading,
}: {
  initial: StepDraft
  withProjectFields?: boolean
  onSave: (d: StepDraft) => void
  onClose: () => void
  heading: string
}) {
  const [d, setD] = useState<StepDraft>(initial)
  const save = () => {
    if (!d.title.trim()) return
    onSave({
      title: d.title.trim(),
      description: d.description?.trim() || undefined,
      dueDate: d.dueDate || undefined,
      note: d.note?.trim() || undefined,
    })
    onClose()
  }
  return (
    <Modal
      open
      onClose={onClose}
      title={heading}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save} disabled={!d.title.trim()}>
            Save
          </Button>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <Field label="Step">
          <Input autoFocus value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
        </Field>
        <Field label="Details" hint="optional">
          <Textarea
            value={d.description ?? ''}
            onChange={(e) => setD({ ...d, description: e.target.value })}
            placeholder="What exactly needs to be true for this to be checked?"
          />
        </Field>
        {withProjectFields && (
          <>
            <Field label="Due date" hint="optional">
              <Input type="date" value={d.dueDate ?? ''} onChange={(e) => setD({ ...d, dueDate: e.target.value })} />
            </Field>
            <Field label="Note for this project" hint="optional">
              <Textarea
                value={d.note ?? ''}
                onChange={(e) => setD({ ...d, note: e.target.value })}
                placeholder="e.g. consent pending from 3 speakers"
              />
            </Field>
          </>
        )}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
