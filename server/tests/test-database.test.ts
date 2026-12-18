import { describe, it, expect } from 'vitest'
import { assertTestDatabase } from './helpers/test-database.js'

describe('destructive test database guard', () => {
  const app = 'postgres://app:secret@localhost:5432/trail_dev'
  it('requires an explicit test target', () => {
    expect(() => assertTestDatabase(undefined, app)).toThrow('TEST_DATABASE_URL')
  })
  it('rejects development databases', () => {
    expect(() => assertTestDatabase(app, app)).toThrow('_test')
  })
  it('recognizes the same database despite different credentials and default ports', () => {
    expect(() => assertTestDatabase('postgres://other@localhost/trail_test',
      'postgresql://app@localhost:5432/trail_test?sslmode=require')).toThrow('must differ')
  })
  it('allows a separate test database', () => {
    expect(() => assertTestDatabase('postgres://app@localhost/trail_test', app)).not.toThrow()
  })
})
