# Project rules

## Overview
- Task management web app for the ZenOne Labs internship assessment.
- Monorepo: backend/ (NestJS + Prisma 6 + PostgreSQL), frontend/ (Next.js App Router + Tailwind CSS).
- Use npm, TypeScript strict mode, Node 22 LTS.

## Code principles
- Write only the code that is needed. No unused dependencies, dead code, commented-out code, or placeholder modules.
- Clear names, small focused functions and files, constants instead of magic numbers.
- Comments only to explain non-obvious reasons.

## Backend
- Flow: Controller -> Service -> Prisma. No separate repository layer.
- Every input goes through a DTO with class-validator. Global ValidationPipe uses whitelist and forbidNonWhitelisted.
- All errors use the global exception filter shape { statusCode, message, error, path, timestamp }.
- Routes are protected by default; public routes are marked with @Public().
- Task queries are scoped to the authenticated user. Another user's task returns 404. Admins are the only exception.
- Never return passwordHash. Secrets come only from environment variables. Never log passwords, tokens, or secrets.

## Frontend
- Follow frontend/DESIGN.md. Use UI/UX Pro Max and 21st.dev when available. Never claim a tool was used if it was not.
- Feature-based structure. Server state with TanStack Query. Forms with react-hook-form + zod.
- Mobile-first, responsive, accessible (labels, focus states, contrast).

## Testing and quality
- Before finishing a task, run lint, build, and tests for every app you touched, and fix failures.
- Unit tests mock external dependencies and cover edge cases.

## Git
- Never create commits and never commit .env files or secrets. The developer commits manually.
- Commit message format: #<task-number>, <short description>

## Task workflow
- Implement only the requested task. Do not start later tasks.
- At the end, list every file created or changed and every design decision that was not specified in the task.
