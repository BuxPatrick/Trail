/** These tests truncate tables. Require an explicitly separate test database. */
export function assertTestDatabase(testUrl: string | undefined, appUrl: string): asserts testUrl is string {
  if (!testUrl) throw new Error('TEST_DATABASE_URL must point to a dedicated test database.')
  const test = new URL(testUrl)
  const app = new URL(appUrl)
  const port = (url: URL) => url.port || '5432'
  if (!decodeURIComponent(test.pathname).endsWith('_test')) {
    throw new Error('The test database name must end in _test.')
  }
  if (test.hostname === app.hostname && port(test) === port(app) && test.pathname === app.pathname) {
    throw new Error('TEST_DATABASE_URL must differ from DATABASE_URL.')
  }
}
