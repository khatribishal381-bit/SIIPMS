import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BACKEND_ROLES, toUiRole } from '../src/api/roles.js'

test('STUDENT backend role renders the student portal', () => {
  assert.equal(toUiRole('STUDENT'), 'student')
})
test('PLACEMENT_ADMIN backend role renders the administrator portal', () => {
  assert.equal(BACKEND_ROLES.admin, 'PLACEMENT_ADMIN')
  assert.equal(toUiRole(BACKEND_ROLES.admin), 'admin')
})
test('INDUSTRY_MENTOR backend role renders the mentor portal', () => {
  assert.equal(toUiRole(BACKEND_ROLES.mentor), 'mentor')
})
test('ACADEMIC_SUPERVISOR backend role renders the supervisor portal', () => {
  assert.equal(toUiRole(BACKEND_ROLES.supervisor), 'supervisor')
})
test('account creation sends the four backend role values', () => {
  assert.deepEqual(Object.values(BACKEND_ROLES).sort(),
    ['STUDENT', 'INDUSTRY_MENTOR', 'ACADEMIC_SUPERVISOR', 'PLACEMENT_ADMIN'].sort())
})
test('unknown role fails closed instead of silently showing another portal', () => {
  assert.equal(toUiRole('ADMIN'), null)
  assert.equal(toUiRole(''), null)
  assert.equal(toUiRole(undefined), null)
})
