import { test } from 'node:test'
import assert from 'node:assert/strict'
import { merge3 } from '../src/lib/merge.ts'
import { normalizeProject } from '../src/lib/normalize.ts'
import type { Project } from '../src/types.ts'

const old = {
  id: 'p1', name: 'Old', description: '', owner: '', accent: 'violet', icon: 'cpu', workflowId: 'w1', workflowName: 'Model Integration',
  createdAt: 1, updatedAt: 1, archived: false, activity: [],
  sections: [{ id: 's1', title: 'Setup', steps: [{ id: 'a', title: 'a', done: true, doneAt: 5 }] }],
} as unknown as Project

test('old single-workflow project becomes one stage, check marks kept', () => {
  const p = normalizeProject(old)
  assert.equal(p.stages.length, 1)
  assert.equal(p.stages[0].name, 'Model Integration')
  assert.equal(p.stages[0].workflowId, 'w1')
  assert.deepEqual(p.stages[0].sections, (old as unknown as { sections: unknown }).sections)
  assert.equal('sections' in p, false)
  assert.equal('workflowName' in p, false)
})

test('two browsers converting the same old project get the same stage id', () => {
  assert.equal(normalizeProject(old).stages[0].id, normalizeProject(structuredClone(old)).stages[0].id)
})

test('new projects pass through untouched', () => {
  const p = normalizeProject(old)
  assert.equal(normalizeProject(p), p)
})

test('checks in different stages by two people both survive', () => {
  const stage = (id: string, done: boolean) => ({ id, workflowId: id, name: id, accent: 'violet', icon: 'cpu', sections: [{ id: id + 's', title: 's', steps: [{ id: id + 'x', title: 'x', done }] }] })
  const base = { id: 'p', stages: [stage('mi', false), stage('rec', false)] }
  const mine = { id: 'p', stages: [stage('mi', true), stage('rec', false)] }
  const theirs = { id: 'p', stages: [stage('mi', false), stage('rec', true)] }
  const out = merge3(base, mine, theirs)
  assert.deepEqual(out.stages.map((s) => s.sections[0].steps[0].done), [true, true])
})
