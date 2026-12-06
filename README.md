# TaskFlow

TaskFlow is a full-stack task management application built for the **ZenOne Labs Full Stack Developer Internship Assessment**.

It provides secure authentication, role-based access control, task management, filtering, search, pagination, and a responsive interface with both list and board views.

[![CI](https://github.com/CoderSansayan21/zenone-labs-fullstack-task-sansayan/actions/workflows/ci.yml/badge.svg)](https://github.com/CoderSansayan21/zenone-labs-fullstack-task-sansayan/actions/workflows/ci.yml)

## Live Demo

| Service | URL |
|---|---|
| Frontend | https://zenone-labs-fullstack-task-sansayan.vercel.app |
| Backend API | https://taskflow-backend-4jj2.onrender.com |
| Swagger API Documentation | https://taskflow-backend-4jj2.onrender.com/docs |
| Health Check | https://taskflow-backend-4jj2.onrender.com/health |

**Note:** The backend is hosted on Render's free tier and may take up to approximately 60 seconds to wake up after inactivity.

## Demo Credentials

The following accounts are created by the demo seed script.

| Role | Email | Password |
|---|---|---|
| User | demo@taskflow.dev | `Demo@12345` |
| Admin | admin@taskflow.dev | `Admin@12345` |

## Features

### Authentication & Authorization
- User registration and login.
- JWT-based authentication.
- Session-aware routing.
- Role-based access control (USER and ADMIN).
- Database-backed role verification.

### Task Management
- Create, read, update, and delete tasks.
- Task statuses: TODO, IN_PROGRESS, and COMPLETED.
- Optional descriptions and due dates.
- User-specific task ownership.
- Administrators can view and manage all users' tasks.

### Search & Organization
- Case-insensitive task search.
- Filter tasks by status.
- Sort by creation date, due date, or title.
- Ascending and descending sorting.
- Offset-based pagination.
- List and drag-and-drop board views.

### User Experience
- Responsive interface.
- Dark, light, and system theme support.
- Optimistic status updates with rollback on failure.
- Loading, empty, and error states.
- Keyboard-accessible interface.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS v4 |
| UI & State | Radix UI, TanStack Query, React Hook Form, Zod, Sonner |
| Backend | NestJS, TypeScript, Passport JWT, Swagger |
| Database | PostgreSQL, Prisma 6 |
| Security | bcryptjs, Helmet, CORS allow-list, throttling |
| Deployment | Vercel, Render, Neon, Docker Compose |
| CI/CD | GitHub Actions |

## Architecture

```text
                    Browser
                       |
                       v
              Next.js Frontend
                   (Vercel)
                       |
                  REST API
                       |
                       v
               NestJS Backend
                  (Render)
                       |
                       v
                Prisma ORM
                       |
                       v
                PostgreSQL
                   (Neon)
```

### Backend Request Flow

```text
HTTP Request
     |
     v
ThrottlerGuard
     |
     v
JwtAuthGuard
     |
     v
RolesGuard
     |
     v
Controller
     |
     v
Service
     |
     v
Prisma
     |
     v
PostgreSQL
```

The `RolesGuard` runs after JWT authentication. Requests without `@Roles` metadata are allowed for any authenticated user. Role restrictions are applied only where explicitly declared.

## Project Structure

```text
TaskFlow/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   └── src/
│       ├── auth/
│       │   ├── registration
│       │   ├── login
│       │   └── JWT strategy
│       ├── common/
│       │   ├── guards/
│       │   ├── decorators/
│       │   ├── filters/
│       │   └── validation/
│       ├── health/
│       ├── tasks/
│       │   ├── task controller
│       │   ├── task service
│       │   ├── DTOs
│       │   └── mapper
│       ├── seed.ts
│       └── main.ts
│
├── frontend/
│   └── src/
│       ├── app/
│       ├── components/
│       ├── features/
│       └── lib/
│
├── docker-compose.yml
└── README.md
```

## Data Model

### User

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| name | VARCHAR(60) | Required user name |
| email | VARCHAR(254) | Unique email address |
| passwordHash | String | bcrypt password hash |
| role | USER / ADMIN | Defaults to USER |
| createdAt | Timestamp | Account creation time |

### Task

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| title | VARCHAR(120) | Required task title |
| description | VARCHAR(1000) | Optional description |
| status | TODO / IN_PROGRESS / COMPLETED | Defaults to TODO |
| dueDate | PostgreSQL DATE | Optional date-only value |
| userId | UUID | Task owner's user ID |
| createdAt | Timestamp | Creation time |
| updatedAt | Timestamp | Automatically updated timestamp |

The Task model uses a foreign key to the User model with cascading deletion.

A composite index on `(userId, status, dueDate)` supports common owner-scoped filtering and due-date queries. Stable sorting also uses `id` as a secondary tie-breaker.

## Getting Started

### Prerequisites

- Node.js 22 LTS
- npm
- PostgreSQL
- Docker Desktop (optional)

### A. Run with Docker

From the repository root:

```bash
docker compose up --build
```

The services are available at:

| Service | Local URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:3001 |
| Swagger | http://localhost:3001/docs |
| Health | http://localhost:3001/health |
| PostgreSQL | localhost:5433 |

The Docker Compose configuration enables demo seeding. Use the demo credentials listed above.

To stop the containers:

```bash
docker compose down
```

To remove the database volume and start with a fresh database:

```bash
docker compose down -v
```

**Warning:** Removing the volume permanently deletes the local database data.

### B. Run Without Docker

#### 1. Configure the backend

Copy the example environment file:

```powershell
Copy-Item backend/.env.example backend/.env
```

Configure the required backend environment variables:

- `DATABASE_URL`
- `DIRECT_URL`
- `CORS_ORIGIN`
- `JWT_SECRET`

#### 2. Install dependencies and run migrations

```bash
cd backend
npm ci
npx prisma migrate deploy
npm run seed
npm run start:dev
```

The seed script creates demo accounts only when `SEED_DEMO_DATA=true`.

#### 3. Configure and run the frontend

Open another terminal:

```powershell
Copy-Item frontend/.env.example frontend/.env.local
```

Set `NEXT_PUBLIC_API_URL` to:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

Then run:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:3000 in your browser.

## Environment Variables

### Backend

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | No | `development` | Application environment |
| `PORT` | No | `3001` | Backend server port |
| `DATABASE_URL` | Yes | — | Pooled PostgreSQL connection URL |
| `DIRECT_URL` | Yes | — | Direct PostgreSQL URL for migrations |
| `CORS_ORIGIN` | Yes | — | Allowed frontend origin |
| `JWT_SECRET` | Yes | — | Secret used to sign JWTs; minimum 32 characters |
| `JWT_EXPIRES_IN` | No | `2h` | JWT expiration duration |
| `SEED_DEMO_DATA` | No | `false` | Enables demo data seeding when set to `true` |

### Frontend

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Yes | Public base URL of the NestJS API |

**Security:** Never commit `.env` files, database connection strings, or JWT secrets to GitHub. `NEXT_PUBLIC_API_URL` is intentionally public because the browser needs the API endpoint.

## API Documentation

**Production API Base URL:**

```text
https://taskflow-backend-4jj2.onrender.com
```

Interactive Swagger documentation:

https://taskflow-backend-4jj2.onrender.com/docs

Authenticated requests use:

```http
Authorization: Bearer <accessToken>
```

### API Endpoints

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a new user |
| POST | `/auth/login` | Public | Authenticate a user |
| GET | `/auth/me` | Bearer | Get current user details |
| GET | `/health` | Public | Check application and database health |
| POST | `/tasks` | Bearer | Create a task |
| GET | `/tasks` | Bearer | List tasks |
| PUT | `/tasks/:id` | Bearer | Update a task |
| DELETE | `/tasks/:id` | Bearer | Delete a task |

### Authentication

#### Register

`POST /auth/register`

Request:

```json
{
  "name": "Demo User",
  "email": "demo@example.com",
  "password": "Password1"
}
```

Success: `201 Created`

Returns an access token and user information.

Possible errors:
- `400` – Validation error.
- `409` – Email already registered.
- `429` – Rate limit exceeded.

#### Login

`POST /auth/login`

Request:

```json
{
  "email": "demo@example.com",
  "password": "Password1"
}
```

Success: `200 OK`

Returns an access token and user information.

Possible errors:
- `400` – Validation error.
- `401` – Invalid email or password.
- `429` – Rate limit exceeded.

#### Get Current User

`GET /auth/me`

Requires a valid Bearer token.

Returns the authenticated user's information, including their database-backed role.

### Tasks

#### Create Task

`POST /tasks`

Request:

```json
{
  "title": "Prepare release notes",
  "description": "Summarize the changes",
  "status": "TODO",
  "dueDate": "2026-12-31"
}
```

`title` is required. Other fields are optional. The server assigns task ownership from the authenticated user; `userId` is never accepted from the client.

#### List Tasks

`GET /tasks`

Supported query parameters:

| Parameter | Description | Default |
|---|---|---|
| `status` | Filter by task status | All |
| `search` | Case-insensitive search | None |
| `page` | Page number | `1` |
| `limit` | Items per page; maximum 50 | `10` |
| `sortBy` | `createdAt`, `dueDate`, or `title` | `createdAt` |
| `order` | `asc` or `desc` | `desc` |
| `scope` | `mine` or `all` | `mine` |

`scope=all` is available only to administrators.

#### Update Task

`PUT /tasks/:id`

Example:

```json
{
  "status": "COMPLETED"
}
```

Only the supplied fields are updated. Optional descriptions and due dates can be cleared using `null`.

#### Delete Task

`DELETE /tasks/:id`

Returns `204 No Content` on successful deletion.

### Error Responses

The API uses a consistent error response structure:

```json
{
  "statusCode": 400,
  "message": [
    "title must be shorter than or equal to 120 characters"
  ],
  "error": "Bad Request",
  "path": "/tasks",
  "timestamp": "2026-12-05T00:00:00.000Z"
}
```

The `message` field can contain a string or an array of validation messages.

## Design Decisions & Trade-offs

- **JWT authentication:** Uses Bearer tokens stored in browser local storage for this assessment. A production system would preferably use secure HttpOnly and SameSite cookies with CSRF protection and a carefully designed refresh-token flow.
- **Prisma ORM:** Provides typed database access and migrations without requiring a separate repository abstraction.
- **Controller-Service architecture:** Uses a focused Controller → Service → Prisma flow.
- **Resource ownership:** Other users' tasks return `404` rather than `403` to avoid revealing resource existence.
- **Database-backed roles:** The JWT strategy reloads the user from the database. Role changes take effect on the next request rather than trusting role claims from an old token.
- **Date-only storage:** `dueDate` uses PostgreSQL `DATE` to preserve calendar dates without timezone conversion.
- **Partial updates:** `PUT` accepts partial updates to match the task editor's changed-field payloads.
- **Pagination:** Offset pagination is used with a stable secondary sort. Cursor pagination may be more appropriate at a much larger scale.
- **Server state:** TanStack Query manages API state and optimistic updates.
- **URL-driven filters:** Search, filtering, sorting, scope, and pagination are reflected in the task-list URL.

## Security Measures

- Passwords are hashed using bcryptjs.
- Password hashes are never returned by API responses.
- Login uses a dummy hash path for unknown users to reduce username-enumeration timing differences.
- Global validation uses whitelist and `forbidNonWhitelisted`.
- Helmet provides HTTP security headers.
- CORS uses a configured origin allow-list.
- Global and route-specific throttling protect against request bursts.
- Ownership checks restrict normal users to their own tasks.
- Admin authorization is enforced on the backend.
- Clients cannot assign themselves an ADMIN role or submit another user's `userId`.
- JWT tokens have a finite lifetime.

## Edge Cases Handled

- Invalid calendar dates, such as `2026-02-30`.
- Non-padded date formats.
- Blank descriptions stored as `null`.
- Explicit clearing of descriptions and due dates.
- Invalid or empty update bodies.
- Unexpected client fields.
- Invalid UUIDs and enum values.
- Out-of-range pagination parameters.
- Limits exceeding 50.
- Cross-user task access restrictions.
- Empty pages and pages beyond the final page.
- Case-insensitive search.
- Due-date sorting with null values last in both directions.
- Stable sorting using an `id` tie-breaker.
- Expired or invalid authentication tokens.
- Duplicate email registration.
- Rate-limited login and registration requests.
- Frontend network failures, expired sessions, optimistic rollback, debounced search, and stale task deletion.

## Performance Notes

- The `(userId, status, dueDate)` composite index supports common owner-scoped queries.
- List queries use Prisma `skip` and `take`.
- Pagination limits are capped at 50.
- Stable ordering reduces pagination inconsistencies.
- Prisma selects only the fields needed for API responses.
- Owner details are included only for an administrator's all-task view.
- Frontend search is debounced by 300 ms.
- TanStack Query keeps previous query data visible while fetching.

## Testing

### Backend

```bash
cd backend
npm test
npm run lint
npm run build
```

Backend Jest tests cover authentication, validation, guards, task service rules, mapping, and integration behavior with mocked Prisma/services where appropriate.

### Frontend

```bash
cd frontend
npm test
npm run lint
npm run typecheck
npm run build
```

Frontend tests use Vitest and React Testing Library to cover date and URL-state logic, schemas, API error handling, task forms, filters, cards, and login behavior.

### API Smoke Tests

Run against a running local API:

```powershell
.\smoke-test.ps1 -Api http://localhost:3001 -Frontend http://localhost:3000
```

The PowerShell smoke test checks:
- Authentication and registration.
- Validation and error responses.
- Task CRUD operations.
- User ownership isolation.
- Admin access.
- CORS behavior.
- Rate limiting.

Admin checks require demo seed data. The final test intentionally triggers the login rate limit, so wait approximately one minute before running the script again.

## CI/CD & Deployment

### GitHub Actions

The CI workflow runs:

- Backend lint, tests, Prisma generation, and build.
- Frontend lint, typecheck, tests, and build.
- Docker image builds.
- Docker Compose configuration validation.

The Docker job runs only after the application jobs succeed.

### Neon — PostgreSQL

1. Create a PostgreSQL database in Neon.
2. Configure `DATABASE_URL` using the pooled connection URL.
3. Configure `DIRECT_URL` using the direct connection URL.
4. Keep both URLs in the deployment environment.
5. Run Prisma migrations:

```bash
npx prisma migrate deploy
```

The backend Docker image runs migrations at startup.

### Render — Backend

1. Create a Docker Web Service.
2. Set the root directory to `backend`.
3. Configure the backend environment variables.
4. Set the health check path to `/health`.
5. Configure the allowed frontend origin using `CORS_ORIGIN`.
6. Set `SEED_DEMO_DATA=true` only when demo data is wanted.

### Vercel — Frontend

1. Import the GitHub repository.
2. Set the project root directory to `frontend`.
3. Select the Next.js framework preset.
4. Configure `NEXT_PUBLIC_API_URL` with the deployed backend URL.
5. Redeploy after changing the build-time environment variable.

Never commit production secrets or database credentials to the repository.

## Evaluation Criteria Mapping

| Assessment Criterion | Implementation |
|---|---|
| Full-stack integration | Next.js frontend, NestJS API, Prisma, PostgreSQL |
| Code structure | Feature-based frontend and modular NestJS backend |
| API design | REST endpoints, DTO validation, Swagger |
| UI/UX | Responsive UI, accessible forms, themes, loading and error states |
| Deployment | Docker, Vercel, Render, Neon |
| Problem solving | Ownership isolation, stable pagination, optimistic rollback, date-only handling |
| Docker | Multi-stage images, non-root runtime, health checks |
| Bonus: RBAC | Roles decorator, RolesGuard, admin task scope |
| Bonus: Search & Pagination | Prisma filtering, sorting, pagination |
| Bonus: Testing | Jest, Vitest, React Testing Library |
| Bonus: Advanced UI | Themes, optimistic updates, board view, drag and drop |

## Author

**Tharmaradnam Sansayan**

GitHub: [@CoderSansayan21](https://github.com/CoderSansayan21)

Project Repository: [zenone-labs-fullstack-task-sansayan](https://github.com/CoderSansayan21/zenone-labs-fullstack-task-sansayan)

---
