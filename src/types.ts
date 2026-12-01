export type Accent = 'violet' | 'rose' | 'emerald' | 'sky' | 'amber'
export type IconKey = 'cpu' | 'mic' | 'star' | 'layers' | 'rocket' | 'flask' | 'trophy'

export interface Step {
  id: string
  title: string
  description?: string
}

export interface Section {
  id: string
  title: string
  steps: Step[]
}

/** A reusable template. Projects get a full copy of it when they are created. */
export interface Workflow {
  id: string
  name: string
  description: string
  accent: Accent
  icon: IconKey
  sections: Section[]
  createdAt: number
  updatedAt: number
}

export interface ProjectStep extends Step {
  done: boolean
  doneAt?: number
  dueDate?: string // YYYY-MM-DD
  note?: string
}

export interface ProjectSection {
  id: string
  title: string
  steps: ProjectStep[]
}

export type ActivityType =
  | 'created'
  | 'checked'
  | 'unchecked'
  | 'added'
  | 'edited'
  | 'deleted'
  | 'completed'
  | 'reopened'
  | 'archived'

export interface Activity {
  id: string
  at: number
  type: ActivityType
  text: string
}

/** One workflow copied into a project. */
export interface ProjectStage {
  id: string
  workflowId: string
  name: string
  accent: Accent
  icon: IconKey
  sections: ProjectSection[]
}

export interface Project {
  id: string
  name: string
  description: string
  owner: string
  accent: Accent
  icon: IconKey
  startDate?: string
  dueDate?: string
  createdAt: number
  updatedAt: number
  completedAt?: number
  archived: boolean
  stages: ProjectStage[]
  activity: Activity[]
}

export interface State {
  version: 1
  workflows: Workflow[]
  projects: Project[]
}
