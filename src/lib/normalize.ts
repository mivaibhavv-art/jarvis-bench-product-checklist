import type { Project } from '../types'

/**
 * Older projects held one workflow's sections directly. Turn them into a project
 * with a single stage. The stage id is derived from the project id so every
 * browser converting the same old project ends up with the same stage.
 */
export function normalizeProject(raw: Project): Project {
  const p = raw as Project & { sections?: Project['stages'][number]['sections']; workflowId?: string; workflowName?: string }
  if (Array.isArray(p.stages)) return p
  const { sections = [], workflowId = '', workflowName = 'Checklist', ...rest } = p
  return { ...rest, stages: [{ id: `${p.id}-stage`, workflowId, name: workflowName, accent: p.accent, icon: p.icon, sections }] }
}
