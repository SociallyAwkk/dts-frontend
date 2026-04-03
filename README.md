# HMCTS Dev Test Frontend

This frontend is a server-rendered task management interface for the DTS developer technical test. It sits on top of the completed backend API and lets caseworkers create tasks, review the queue, update task status, inspect task detail, and delete tasks.

## What it does

- Lists all tasks from the backend API in a caseworker-focused dashboard
- Creates a task with title, optional description, status, and due date/time
- Shows a single task detail page
- Updates task status only
- Deletes a task with a confirmation step
- Handles validation and backend error responses

## Stack

- Node.js
- TypeScript
- Express
- Nunjucks
- GOV.UK Frontend
- Jest, Supertest, Nock, CodeceptJS

## Assumptions

- The backend API runs locally at `http://localhost:4000`
- The frontend follows the backend contract exactly, so task updates are limited to `status`
- The API exposes the OpenAPI-documented endpoints:
  - `GET /tasks`
  - `POST /tasks`
  - `GET /tasks/{id}`
  - `PATCH /tasks/{id}/status`
  - `DELETE /tasks/{id}`

## Running locally

1. Install dependencies with `yarn install`
2. Build frontend assets with `yarn build`
3. Start the frontend in development mode with `yarn start:dev`
4. Open `https://localhost:3100/tasks`

If your backend is not on the default URL, set `TASKS_API_BASE_URL` before starting the app.

## Scripts

- `yarn start:dev` runs the HTTPS development server with webpack middleware
- `yarn build` builds frontend assets
- `yarn test` runs unit and route tests
- `yarn test:unit` runs utility-level tests
- `yarn test:routes` runs route tests with backend API calls mocked by Nock
- `yarn test:functional` runs CodeceptJS browser tests against the local app
- `yarn lint` runs ESLint, Stylelint, and Prettier checks

## Project structure

- `src/main/routes` contains Express routes
- `src/main/services/taskApi.ts` wraps backend API calls
- `src/main/utils/tasks.ts` contains view-model and validation logic
- `src/main/views/tasks` contains the Nunjucks task pages
- `src/test` contains unit, route, and functional tests

## Notes for reviewers

- The UI is intentionally server-rendered to keep the challenge focused on clean backend integration, validation, and testability
- Status updates are implemented as a dedicated flow because the backend only supports status changes after task creation
