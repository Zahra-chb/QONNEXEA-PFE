# QNNEXA Project Guide

## Overview

QNNEXA is a bank queue management system with:

- A React frontend in `frontend/`
- A Node.js + Express backend in `backend/`
- Sequelize models for queue, users, counters, services, appointments, notifications, surveys, and FAQ
- Socket.IO for real-time ticket and dashboard updates

The product supports several usage modes:

- Public queue ticket creation
- Physical ticket creation from a tablet-like UI
- Queue tracking
- Employee dashboard for serving tickets
- Admin and super admin dashboards
- VIP appointment management
- Satisfaction surveys

## Repository Structure

- `frontend/`: Create React App application
- `backend/`: Express API and business logic
- `database/`: SQL and related database assets
- `docs/`: project documentation
- `.github/workflows/`: CI/CD workflow

## Frontend Summary

Main frontend entry points:

- `frontend/src/index.js`: React bootstrap
- `frontend/src/App.js`: route map
- `frontend/src/config.js`: backend and socket URL resolution
- `frontend/src/services/`: API access layer
- `frontend/src/pages/`: screens and dashboards

Main routes from `frontend/src/App.js`:

- `/`: tablet welcome and physical ticket creation entry
- `/create-ticket`: virtual ticket creation
- `/queue`: queue status and user ticket flow
- `/track-queue/:ticketId?`: physical ticket tracking
- `/satisfaction/:ticketId?`: survey page
- `/faq`: FAQ page
- `/support`: chatbot/support page
- `/employee-login`, `/employee`: employee login and dashboard
- `/vip-login`, `/vip`: VIP login and dashboard
- `/admin-login`, `/admin`, `/counter-admin`: admin flows
- `/superadmin-login`, `/superadmin`: super admin flows

## Backend Summary

Main backend entry points:

- `backend/src/server.js`: full server, security middleware, Socket.IO, and route registration
- `backend/src/app.js`: smaller Express app wrapper
- `backend/src/config/database.js`: current database connection
- `backend/src/models/`: Sequelize models and relations
- `backend/src/routes/`: API route files
- `backend/src/controllers/`: request handlers
- `backend/src/services/`: queue, notifications, cleanup, stats, and helper logic

Core domain models:

- `User`: staff, client, vip client, admin, super admin
- `Service`: banking services like account opening, withdrawal, deposit, loan, complaint
- `Ticket`: queue item with priority, status, service, counter, employee, timestamps
- `Counter`: physical counter/desk with status and service capabilities
- `Notification`: app notifications for upcoming turn, VIP priority, etc.
- `Survey`: satisfaction feedback linked to a ticket
- `Appointment`: VIP appointment booking
- `Advisor`: advisor profile for appointments
- `Agency`: branch/agency grouping
- `FAQ`: FAQ items

## Main User Flows

### 1. Physical ticket flow

1. User lands on `/` or `/tablet`.
2. `Tablet.jsx` loads available services from the backend.
3. User selects a service.
4. The frontend calls `POST /api/tickets/generate`.
5. A physical ticket is created and displayed in `PhysicalTicketDisplay`.

### 2. Virtual ticket flow

1. User lands on `/create-ticket`.
2. Services are loaded from the backend.
3. User chooses a service.
4. The frontend creates a ticket and stores basic ticket data in `localStorage`.
5. User is redirected to `/queue`.

### 3. Track queue flow

1. User opens `/track-queue` or `/track-queue/:ticketId`.
2. The page loads general queue stats.
3. The page fetches a ticket by number.
4. If the ticket is physical, the page shows current status and estimated wait.

### 4. Employee flow

1. Employee logs in.
2. Dashboard reads the authenticated user from `localStorage`.
3. Dashboard fetches queue and counter state.
4. Employee can call next ticket, start serving, complete service, and mark missed tickets.
5. Socket.IO is used for live refresh.

### 5. VIP flow

1. VIP user logs in.
2. Dashboard loads services, appointments, and unread notifications.
3. VIP user can request an appointment.
4. Admin/counter admin can confirm or cancel appointments.

### 6. Satisfaction flow

1. After service completion, the client can open `/satisfaction/:ticketId`.
2. The page submits a survey through the backend.
3. Admin dashboards can consume survey stats.

## Current Backend API Areas

The codebase currently exposes these main groups of routes:

- `/api/auth`: login, register, profile
- `/api/tickets`: ticket generation, queue views, date filtering, some management actions
- `/api/employee`: employee dashboard and ticket-serving actions
- `/api/admin`: service, user, counter, agency, and appointment administration
- `/api/stats`: daily, realtime, period, employee, service, and counter stats
- `/api/counter-admin`: counter admin dashboards and appointment handling
- `/api/vip`: VIP appointments and slots
- `/api/survey`: survey submission and metrics
- `/api/faq`: FAQ content

Note: the backend contains multiple overlapping route/controller styles. The app works from the active route files mounted in `backend/src/server.js`, not from every file present in `backend/src/routes/`.

## Real-Time Features

Socket.IO is initialized in `backend/src/server.js`.

Current live events include:

- `ticket_created`
- `ticket_called`
- `ticket_completed`
- `stats_update`
- `daily_report_update`
- custom ticket tracking room events such as `track-ticket`

Frontend dashboards such as employee/admin views subscribe to these updates for near real-time refresh.

## Database

The project contains evidence of both SQLite and MySQL usage:

- `backend/src/config/init-db.js` initializes SQLite
- `backend/src/config/database.js` currently points to MySQL on localhost
- `backend/src/database/bank_queue.db` exists in the repo

This means the project has evolved across more than one database setup. Before running in a new environment, decide on one database strategy and keep it consistent.

## How To Run Locally

### Prerequisites

- Node.js 20 recommended
- npm
- MySQL if you keep the current `backend/src/config/database.js`

### Backend

From `backend/`:

```bash
npm install
npm run dev
```

Or:

```bash
npm start
```

### Frontend

From `frontend/`:

```bash
npm install
npm start
```

Frontend dev server default:

- `http://localhost:3000`

Backend default:

- `http://localhost:5000`

## How To Use The App

### Public user

1. Open `/` for the tablet experience or `/create-ticket` for a virtual ticket flow.
2. Select a service.
3. Save or note the generated ticket number.
4. Use `/queue` or `/track-queue` to monitor progress.
5. Submit feedback on `/satisfaction`.

### Employee

1. Open `/employee-login`.
2. Authenticate with an employee account.
3. Access `/employee`.
4. Call next ticket, start service, and complete service from the dashboard.

### Admin

1. Open `/admin-login`.
2. Authenticate with an admin account.
3. Access `/admin` or `/counter-admin`.
4. Review counters, daily tickets, queue evolution, and appointments.

### Super Admin

1. Open `/superadmin-login`.
2. Authenticate with a super admin account.
3. Access `/superadmin`.
4. Manage agencies, services, counters, and users.

### VIP user

1. Open `/vip-login`.
2. Authenticate with a VIP account.
3. Access `/vip`.
4. Book appointments and review notifications.

## Configuration Notes

Important current behavior:

- Frontend API URLs are dynamically built from the browser hostname.
- Several pages still call `http://localhost:5000` directly.
- Backend CORS and Socket.IO origins are currently tuned for local IP/localhost development.
- Secrets such as DB credentials and JWT fallback values are not fully externalized.

This is workable for local development but should be cleaned before production deployment.

## Deployment Direction

Recommended production setup:

- Firebase Hosting for the frontend
- Cloud Run for the backend
- Cloud SQL for MySQL
- GitHub Actions for CI/CD

The repository already contains a starter workflow at `.github/workflows/ci-cd.yml`.

## Known Gaps In Current State

- The backend contains duplicate middleware and overlapping route/controller patterns.
- Some files appear experimental, backup, or partially migrated.
- Some frontend pages and services use different conventions for tokens and API URLs.
- The codebase needs a configuration pass before a stable production deployment.

## Recommended Next Steps

1. Unify backend route registration around one clear API structure.
2. Move all URLs, secrets, and database credentials to environment variables.
3. Standardize frontend API usage through one shared client.
4. Remove dead, backup, and outdated files.
5. Add automated tests for the main ticket lifecycle and authentication flows.
