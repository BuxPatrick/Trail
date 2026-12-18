# Trail

Trail is a lightweight project manager and task tracker inspired by Jira, built
from scratch as a learning project.

The goal is not to clone Jira feature-for-feature. Trail is focused on the core
workflow: create projects, track tickets, move work through statuses, and
eventually collaborate with other users across personal and shared workspaces.

## Current MVP

Trail currently supports:

- Neon Auth sign up and login
- Automatic personal workspace creation
- Project creation with internally generated project keys
- Ticket creation inside projects
- Ticket status tracking across:
  - Backlog
  - To do
  - In progress
  - Blocked
  - Done
  - Closed
- Ticket priority tracking
- Ticket detail editing
- Ticket deletion
- Project rename and archive
- A homepage task view showing open assigned work across projects
- Urgent and blocked tasks surfaced first

## Tech Stack

- React
- TypeScript
- Vite
- Express
- PostgreSQL
- Kysely
- Neon Auth
- Vercel
- Vitest
- Playwright

## Project Structure

```txt
client/   React frontend
server/   Express API and database services
shared/   Shared schemas, enums, and TypeScript types
api/      Vercel serverless entrypoint
e2e/      Playwright smoke tests
docs/     Design specs and implementation plans
```

## Getting Started

Use Node.js 24 or newer. A live Neon Auth project is required for real sign up
and login. No hosted website is needed to run Trail locally.

### 1. Install dependencies

```sh
npm ci
```

### 2. Set up environment variables

Create a `.env` file from the example:

```sh
cp .env.example .env
```

Required values:

```env
DATABASE_URL=postgresql://...
NEON_AUTH_URL=https://your-neon-auth-url/neondb/auth
```

The client also needs:

```env
VITE_NEON_AUTH_URL=https://your-neon-auth-url/neondb/auth
```

### 3. Run database migrations

For a local PostgreSQL instance, start Docker Desktop and run:

```sh
docker compose up -d --wait
```

This creates separate `trail_dev` and `trail_test` databases on first startup.
If port 5432 is already occupied, use your existing PostgreSQL installation and
create those two databases, then adjust the URLs in `.env`. The Docker init
script only runs when the volume is first created.

```sh
npm run migrate
```

### 4. Start the API server

```sh
npm run dev:server
```

### 5. Start the client

```sh
npm run dev:client
```

The app runs locally at:

```txt
http://localhost:5173
```

## Commands

| Command | Description |
| --- | --- |
| `npm run dev:server` | Start the Express API |
| `npm run dev:client` | Start the Vite frontend |
| `npm run migrate` | Run database migrations |
| `npm run typecheck` | Run TypeScript checks |
| `npm run test` | Run unit and integration tests |
| `npm run e2e` | Run Playwright smoke tests |
| `npm run e2e:public` | Run browser navigation tests without Neon credentials |
| `npm run build` | Build the app for production |

## Neon Auth configuration

In the existing Neon project, open Better Auth settings and register every exact
app origin under trusted domains. Production currently uses
`https://mira-mu-three.vercel.app`. A successful Vercel deployment does not add
this domain to Neon automatically. Keep `VITE_NEON_AUTH_URL` and server
`NEON_AUTH_URL` pointed at the same branch’s Auth URL. Do not use a wildcard
that trusts every Vercel app.

Signup and email/password sign-in must be enabled. The current branch does not
require email verification; if enabling it later, add the verification UI first.

## Password recovery

Choose **Forgot password?** on the sign-in screen. Trail sends a Neon Auth
one-time code via `forgetPassword.emailOtp`, then submits the code and new
password through `emailOtp.resetPassword`. This uses the existing Neon email
provider. Codes are never stored by Trail; the provider validates expiry and
attempt limits. The UI confirms matching passwords of at least 12 characters,
limits rapid resends, and returns users to sign-in after a successful reset.

Recovery is available at `/forgot-password` even with an active session. The
`/reset-password` screen receives the email via navigation state; opening it
without that context returns to the email request screen.

## Verification

`npm test` runs unit tests and API integration tests against PostgreSQL. It
applies migrations and truncates the configured test tables. Set an explicit
`TEST_DATABASE_URL` whose database name ends in `_test`; it must differ from the
application database. API tests mock identity verification while exercising
real relational persistence, workspace provisioning, permissions, project
archival, ticket operations, and concurrent ticket numbering.

Install the browser once with `npx playwright install chromium`, then run
`npm run e2e:public`. These browser checks exercise signed-out navigation and the redesigned workspace,
including search, filters, status changes, failed updates, project navigation,
and mobile ticket editing. Workspace checks use isolated API and auth fixtures;
they do not connect to a real user account. The separate `npm run e2e` lifecycle smoke test requires
both local servers, a migrated development database, and a working Neon Auth
project configured to allow `http://localhost:5173`. It creates a disposable
signup account; use a dedicated development auth project without email
verification for this automated signup flow.

GitHub Actions runs typechecking, all unit/API tests, the production build,
and the public browser checks on pushes and pull requests. It does not use
production credentials or claim live Neon signup coverage.

## Architecture and resume features

The React client calls Express routes using Neon bearer tokens. Verified
identities are provisioned into a user, personal workspace, and membership in
one transaction. Services enforce workspace access before using Kysely to
query PostgreSQL. Ticket numbers are allocated atomically per project.

| Feature | Implementation |
| --- | --- |
| Ticket creation, editing, priority and status changes, deletion | `server/src/services/ticket.service.ts`, board and ticket detail pages |
| Blocked work tracking | `blocked` status and urgent/blocked ordering in the home task view |
| Archival | Project archive/unarchive; archived projects are excluded from the active task view |
| Relational persistence | Versioned migrations for users, workspaces, memberships, projects and tickets |
| Authentication and automatic provisioning | Neon token verification and `auth.service.ts` |
| API and browser tests | `server/tests/` and `e2e/` |

Ticket-level archival is represented by the `closed` status; the explicit
archive operation belongs to projects. Team invitations and collaboration UI
remain future work. Dependency updates include Vitest 5, Kysely 0.29, and Zod 4.
The Neon beta SDK still brings transitive authentication dependencies flagged by
`npm audit`; review those before a production deployment. Live Neon signup was
not validated by the automated public browser checks.

## Product Direction

Trail is being built incrementally. Each increment should leave the app usable
and deployable.

Planned next areas:

- Collaboration workspaces
- Inviting users
- Assigning tickets to other users
- Epics
- Project-level members
- Better filtering and task views
- Production hardening

## Design Notes

Trail treats personal work and collaboration work as workspaces. A user's
personal area is simply a private workspace with one member. This keeps the
model simple now while leaving room for team collaboration later.

Projects have short internal keys used for readable ticket labels like `TRA-1`,
but users do not need to create those keys manually. Trail generates them
automatically from the project name.
