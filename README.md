# TaskFlow

TaskFlow is a full-stack task management application built for the ZenOne Labs internship assessment.

[![CI](https://github.com/<GITHUB_USERNAME>/zenone-labs-fullstack-task-sansayan/actions/workflows/ci.yml/badge.svg)](https://github.com/<GITHUB_USERNAME>/zenone-labs-fullstack-task-sansayan/actions/workflows/ci.yml)

## Live demo

- Frontend: <FRONTEND_URL>
- Backend API: <BACKEND_URL>
- API docs: <BACKEND_URL>/docs
- Health: <BACKEND_URL>/health

The free-tier backend may take up to ~60 seconds to wake up on the first request.

## Demo credentials

These public demo credentials are created by the optional seed.

| Role | Email | Password |
| --- | --- | --- |
| User | demo@taskflow.dev | Demo@12345 |
| Admin | admin@taskflow.dev | Admin@12345 |

## Features

- Registration, login, JWT authentication, and session-aware routing.
- Task CRUD with TODO, IN_PROGRESS, and COMPLETED statuses.
- Filtering, case-insensitive search, sorting, and offset pagination.
- Role-based access: administrators can view all tasks and manage any task.
- Optimistic status updates with rollback on failure.
- Dark/light/system theme support.
- Responsive, keyboard-accessible interface with accessible loading and error states.
- Board view with drag and drop. <!-- verify: board view -->

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS v4 |
| UI and state | Radix UI, TanStack Query, React Hook Form, Zod, Sonner |
| Backend | NestJS, TypeScript, Passport JWT, Swagger |
| Data | Prisma 6, PostgreSQL |
| Security | bcryptjs, Helmet, CORS allow-list, throttling |
| Delivery | Docker Compose, GitHub Actions |

## Architecture

```mermaid
flowchart LR
  Browser --> Next[Next.js on Vercel]
  Next --> API[NestJS API on Render]
  API --> DB[PostgreSQL on Neon]
```

Backend request flow:

```text
HTTP request -> ThrottlerGuard -> JwtAuthGuard -> RolesGuard -> Controller -> Service -> Prisma -> PostgreSQL
```

The roles guard runs after JWT authentication. A request with no `@Roles` metadata is allowed for any authenticated user; role restrictions are applied only where declared.

```text
backend/
  prisma/       schema and migrations
  src/
    auth/       registration, login, JWT strategy
    common/     guards, decorators, filters, validation
    health/     database health endpoint
    tasks/      task controller, service, DTOs, mapper
    seed.ts
    main.ts
frontend/
  src/
    app/         App Router routes and layouts
    components/ shared UI and application shell
    features/    task feature API, hooks, forms, and views
    lib/         API client, auth, validation, theme helpers
```

## Data model

### User

| Column | Type | Notes |
| --- | --- | --- |
| id | UUID | Primary key |
| name | varchar(60) | Required |
| email | varchar(254) | Required and unique |
| passwordHash | string | bcrypt hash; never returned by the API |
| role | `USER` or `ADMIN` | Defaults to `USER` |
| createdAt | timestamp | Creation time |

### Task

| Column | Type | Notes |
| --- | --- | --- |
| id | UUID | Primary key |
| title | varchar(120) | Required |
| description | varchar(1000) | Nullable |
| status | `TODO`, `IN_PROGRESS`, or `COMPLETED` | Defaults to `TODO` |
| dueDate | PostgreSQL `DATE` | Nullable date-only value |
| userId | UUID | Foreign key to `User`, cascading on delete |
| createdAt | timestamp | Creation time |
| updatedAt | timestamp | Updated automatically |

`Task` has the composite index `(userId, status, dueDate)`. It supports the common owner-scoped status queries and due-date ordering while the service adds a stable `id` tie-breaker for pagination.

## Getting started

### A. Docker

From the repository root, run:

```bash
docker compose up --build
```

The frontend is available at `http://localhost:3000`, the API at `http://localhost:3001`, Swagger at `http://localhost:3001/docs`, and the health endpoint at `http://localhost:3001/health`. PostgreSQL is exposed to the host at port `5433`.

The compose configuration enables demo seeding. Use the demo users above. To remove the database volume and start over:

```bash
docker compose down -v
```

### B. Local development without Docker

Prerequisites: Node.js 22 LTS, npm, and a running PostgreSQL instance.

1. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL`, `DIRECT_URL`, `CORS_ORIGIN`, and a strong `JWT_SECRET`. Copy `frontend/.env.example` to `frontend/.env.local`.
2. Create the database and run migrations:

   ```bash
   cd backend
   npm ci
   npx prisma migrate deploy
   npm run seed
   npm run start:dev
   ```

3. In another terminal:

   ```bash
   cd frontend
   npm ci
   npm run dev
   ```

The local frontend uses port `3000` and the backend uses port `3001`. `npm run seed` builds the backend before running the compiled seed; it seeds only when `SEED_DEMO_DATA=true`.

## Environment variables

### Backend

| Name | Required | Default | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `PORT` | No | `3001` | HTTP port |
| `DATABASE_URL` | Yes | — | Prisma pooled/application database URL |
| `DIRECT_URL` | Yes | — | Direct database URL used by Prisma migrations |
| `CORS_ORIGIN` | Yes | — | Allowed frontend origin |
| `JWT_SECRET` | Yes | — | At least 32 characters |
| `JWT_EXPIRES_IN` | No | `2h` | JWT lifetime |
| `SEED_DEMO_DATA` | No | `false` | Exact boolean string controlling demo seeding |

### Frontend

| Name | Required | Default | Description |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | — | Public base URL of the NestJS API |

## API documentation

Base URL: `<BACKEND_URL>`

Authenticated requests send `Authorization: Bearer <accessToken>`.

| Method | Path | Auth | Role | Description |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | Public | Any | Register a user |
| POST | `/auth/login` | Public | Any | Log in and receive a token |
| GET | `/auth/me` | Bearer | User or admin | Return the current user |
| GET | `/health` | Public | Any | Check database-backed service health |
| POST | `/tasks` | Bearer | User or admin | Create a task for the current user |
| GET | `/tasks` | Bearer | User or admin | List scoped tasks |
| PUT | `/tasks/:id` | Bearer | User or admin | Partially update a task |
| DELETE | `/tasks/:id` | Bearer | User or admin | Delete a task |

### `POST /auth/register`

Request:

```json
{ "name": "Demo User", "email": "demo@example.com", "password": "Password1" }
```

Success (`201`):

```json
{ "accessToken": "<jwt>", "user": { "id": "<uuid>", "name": "Demo User", "email": "demo@example.com", "role": "USER", "createdAt": "2026-12-05T00:00:00.000Z" } }
```

Errors: `400` validation error, `409` duplicate email, `429` rate limit.

### `POST /auth/login`

Request:

```json
{ "email": "demo@example.com", "password": "Password1" }
```

Success (`200`) has the same `AuthResponse` shape as registration. Errors: `400` validation error, `401` invalid credentials, `429` rate limit.

### `GET /auth/me`

No body. Success (`200`) returns:

```json
{ "id": "<uuid>", "name": "Demo User", "email": "demo@example.com", "role": "USER", "createdAt": "2026-12-05T00:00:00.000Z" }
```

Error: `401` for a missing, invalid, or expired token.

### `GET /health`

No body. Success (`200`):

```json
{ "status": "ok" }
```

Error: `503` when the database health query fails.

### `POST /tasks`

Request fields: required `title`; optional `description`, `status`, and `dueDate`. `dueDate` is a real `YYYY-MM-DD` date and may be in the past. `userId` is never accepted.

```json
{ "title": "Prepare release notes", "description": "Summarize the changes", "status": "TODO", "dueDate": "2026-12-31" }
```

Success (`201`):

```json
{ "id": "<uuid>", "title": "Prepare release notes", "description": "Summarize the changes", "status": "TODO", "dueDate": "2026-12-31", "createdAt": "2026-12-05T00:00:00.000Z", "updatedAt": "2026-12-05T00:00:00.000Z" }
```

Errors: `400` validation error, `401` authentication error.

### `GET /tasks`

Query parameters: `status`, `search`, `page` (default `1`), `limit` (default `10`, maximum `50`), `sortBy` (`createdAt`, `dueDate`, or `title`), `order` (`asc` or `desc`), and `scope` (`mine` or `all`). `scope=all` is available only to admins; the default is `mine`.

Success (`200`):

```json
{ "data": [{ "id": "<uuid>", "title": "Prepare release notes", "description": null, "status": "TODO", "dueDate": null, "createdAt": "2026-12-05T00:00:00.000Z", "updatedAt": "2026-12-05T00:00:00.000Z" }], "meta": { "total": 1, "page": 1, "limit": 10, "totalPages": 1 } }
```

For an admin using `scope=all`, each task also includes `owner` with `id`, `name`, and `email`. Errors: `400` invalid query, `401` authentication error, `403` non-admin all-task scope.

### `PUT /tasks/:id`

The UUID path parameter is required. The body is partial; send only fields to change. `description` and `dueDate` may be `null` to clear them.

```json
{ "status": "COMPLETED" }
```

Success (`200`) returns a task in the same shape as task creation. Errors: `400` invalid UUID or body, `401` authentication error, `404` task not found or outside the user's scope.

### `DELETE /tasks/:id`

The UUID path parameter is required. Success is `204 No Content`. Errors: `400` invalid UUID, `401` authentication error, `404` task not found or outside the user's scope.

### Standard errors and pagination

Errors use this shape:

```json
{ "statusCode": 400, "message": ["title must be shorter than or equal to 120 characters"], "error": "Bad Request", "path": "/tasks", "timestamp": "2026-12-05T00:00:00.000Z" }
```

`message` can be a string or an array of validation messages. A list response's `meta` always contains `total`, `page`, `limit`, and `totalPages`; an empty result has `totalPages: 0`. Interactive schemas and examples are also available at `<BACKEND_URL>/docs`.

## Design decisions and trade-offs

- JWT Bearer tokens are stored in browser local storage for this assessment. A production deployment would prefer secure, HttpOnly, SameSite cookies with CSRF protection and a carefully designed refresh-token flow.
- Prisma provides typed database access and migrations without a separate repository abstraction.
- The backend uses the focused Controller -> Service -> Prisma flow; a repository layer would add indirection without a current domain need.
- Other users' tasks return `404` rather than `403` to avoid leaking resource existence.
- The JWT strategy reloads the user from the database, so role changes take effect on the next request and roles are not trusted from token claims.
- `dueDate` is stored as PostgreSQL `DATE`, preserving a calendar date without timezone conversion.
- `PUT` accepts partial updates to match the task editor's changed-field payloads.
- Offset pagination is paired with a stable `id` secondary sort. It is simple for this application; cursor pagination would be preferable at much larger scale.
- TanStack Query handles server state and optimistic status changes.
- The task list URL is the source of truth for filters, sorting, scope, and pagination, making views refreshable and shareable.
- Global throttling limits traffic to 100 requests per 60 seconds, with stricter limits on login and registration.
- Tokens have a finite lifetime and there is no refresh-token endpoint in this assessment.

## Security measures

- Passwords are hashed with bcryptjs and password hashes are excluded from all public user and task responses.
- Login uses a dummy hash path for unknown users to reduce username-enumeration timing differences.
- Global validation uses whitelist and `forbidNonWhitelisted`, so unexpected client fields are rejected.
- Helmet is enabled, with only the Swagger route's CSP relaxed when required by the Swagger UI.
- CORS uses the configured allow-list origin.
- Global and route-specific throttling protect the API from request bursts.
- Ownership checks scope normal-user queries and return `404` for inaccessible tasks.
- The authenticated role is loaded from the database; clients cannot submit `role` or `userId` to gain access.

## Edge cases handled

- Real calendar validation rejects dates such as `2026-02-30` and non-padded date formats.
- Blank descriptions are stored as `null`; descriptions and due dates can be explicitly cleared during updates.
- Empty or unrecognized update bodies are rejected, as are `null` titles and statuses.
- Unknown fields, invalid UUIDs, invalid enums, out-of-range pages, and limits over 50 are rejected.
- Users cannot view, update, or delete another user's task; admins can manage all tasks through `scope=all` or administrative writes.
- Empty pages, pages beyond the final page, zero-result pagination, status filters, and case-insensitive title/description search are handled.
- Due-date sorting places nulls last in both directions and uses `id` as a stable tie-breaker.
- Expired or invalid tokens return `401`; duplicate email returns `409`; burst requests return `429`.
- The frontend handles network failures, expired sessions, optimistic rollback, debounced search, and stale task deletion.

## Performance notes

- The `(userId, status, dueDate)` composite index supports the primary scoped filtering and ordering patterns.
- List queries use `skip`/`take` and count rows in one Prisma transaction; limits are capped at 50.
- The frontend debounces search input by 300 ms and keeps previous query data visible while fetching.
- Stable ordering avoids pagination duplicates/skips among equal sort values.
- Prisma selects only response fields and includes owner data only for an admin's all-task view.

## Testing

Backend tests:

```bash
cd backend
npm test
npm run lint
npm run build
```

They cover authentication, validation, guards, task service rules, mapping, and integration behavior with mocked Prisma/services where appropriate.

Frontend tests:

```bash
cd frontend
npm test
npm run lint
npm run typecheck
npm run build
```

They cover date and URL-state logic, schemas, API error handling, task forms/filters/cards, and login behavior with mocked network boundaries.

## CI/CD and deployment

GitHub Actions runs backend lint, tests, Prisma generation, and build; frontend lint, typecheck, tests, and build; then builds both Docker images and validates the Compose configuration. The Docker job runs only after the two application jobs succeed.

For Neon, create a PostgreSQL database, set `DATABASE_URL` to the pooled/application URL and `DIRECT_URL` to the direct URL, then run Prisma migrations with `npx prisma migrate deploy` (the backend image runs this at startup). Keep both URLs in the deployment environment rather than committing them.

For Render, deploy the backend as a Docker service with root directory `backend`, provide the backend environment variables, expose the configured `PORT`, and configure the health check path `/health`. Set `SEED_DEMO_DATA=true` only when public demo data is wanted.

For Vercel, set the project root directory to `frontend` and configure `NEXT_PUBLIC_API_URL` to the deployed backend URL. Redeploy after changing this build-time variable.

## Evaluation criteria mapping

| Criterion | Where implemented |
| --- | --- |
| Full-stack integration | `frontend/src/lib/api`, `frontend/src/features/tasks`, NestJS controllers/services, Prisma schema |
| Code structure | Feature-based frontend; NestJS modules with controller/service/DTO boundaries |
| API design | Auth, health, and task REST endpoints with DTO validation and Swagger |
| UI/UX | Responsive task UI, accessible forms, theme support, loading/error/empty states |
| Deployment | Dockerfiles, Compose configuration, Render/Vercel/Neon deployment instructions |
| Problem solving | Ownership isolation, stable pagination, optimistic rollback, throttling, date-only handling |
| Docker | Multi-stage non-root images, health checks, migration and seed startup |
| Bonus: RBAC | `Roles` decorator and database-backed `RolesGuard`; admin all-task scope |
| Bonus: pagination/search | Task query DTO, Prisma filtering/count transaction, URL-driven frontend controls |
| Bonus: unit tests | Backend Vitest suite and frontend Vitest/RTL suite |
| Bonus: advanced UI | Optimistic editing/status controls, responsive task cards, and the planned board view marker above |

## Commit convention and author

Use `#<task-number>, <short description>` for commit messages.

Author: Tharmaradnam Sansayan
