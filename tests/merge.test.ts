import { test } from 'node:test'
import assert from 'node:assert/strict'
import { merge3 } from '../src/lib/merge.ts'

const step = (id: string, done = false, extra: object = {}) => ({ id, title: id, done, ...extra })
const project = (steps: object[], activity: object[] = []) => ({
  id: 'p1',
  name: 'Project',
  sections: [{ id: 's1', title: 'Setup', steps }],
  activity,
})

test('two people check different steps at the same time: both checks survive', () => {
  const base = project([step('a'), step('b')])
  const mine = project([step('a', true, { doneAt: 1 }), step('b')], [{ id: 'x1', at: 1, text: 'Checked a' }])
  const theirs = project([step('a'), step('b', true, { doneAt: 2 })], [{ id: 'x2', at: 2, text: 'Checked b' }])
  const out = merge3(base, mine, theirs) as ReturnType<typeof project>
  const steps = out.sections[0].steps as { id: string; done: boolean }[]
  assert.deepEqual(steps.map((s) => [s.id, s.done]), [['a', true], ['b', true]])
  assert.deepEqual((out.activity as { id: string }[]).map((a) => a.id), ['x2', 'x1']) // newest first
})

test('step added remotely and another added locally: both kept', () => {
  const base = project([step('a')])
  const mine = project([step('a'), step('local-new')])
  const theirs = project([step('a'), step('remote-new')])
  const out = merge3(base, mine, theirs) as ReturnType<typeof project>
  assert.deepEqual((out.sections[0].steps as { id: string }[]).map((s) => s.id), ['a', 'local-new', 'remote-new'])
})

test('step deleted remotely and untouched locally: stays deleted', () => {
  const base = project([step('a'), step('b')])
  const mine = project([step('a', true), step('b')])
  const theirs = project([step('a')])
  const out = merge3(base, mine, theirs) as ReturnType<typeof project>
  assert.deepEqual((out.sections[0].steps as { id: string; done: boolean }[]).map((s) => [s.id, s.done]), [['a', true]])
})

test('step deleted remotely but edited locally: the edit is kept', () => {
  const base = project([step('a'), step('b')])
  const mine = project([step('a'), step('b', true)])
  const theirs = project([step('a')])
  const out = merge3(base, mine, theirs) as ReturnType<typeof project>
  assert.deepEqual((out.sections[0].steps as { id: string }[]).map((s) => s.id), ['a', 'b'])
})

test('same field changed on both sides: local wins, other fields merge', () => {
  const base = { id: 'p', name: 'Old', owner: 'A' }
  const out = merge3(base, { id: 'p', name: 'Mine', owner: 'A' }, { id: 'p', name: 'Theirs', owner: 'B' })
  assert.deepEqual(out, { id: 'p', name: 'Mine', owner: 'B' })
})

test('only one side changed: that side is returned as is', () => {
  const base = project([step('a')])
  const theirs = project([step('a', true)])
  assert.deepEqual(merge3(base, base, theirs), theirs)
  assert.deepEqual(merge3(base, theirs, base), theirs)
})

test('optional field cleared on one side (uncheck removes doneAt)', () => {
  const base = project([step('a', true, { doneAt: 5 })])
  const mine = project([step('a', false)])
  const out = merge3(base, mine, base) as ReturnType<typeof project>
  assert.equal('doneAt' in (out.sections[0].steps[0] as object), false)
})
