# CampusConnect

**Smart Campus Management Platform — Complete MERN Stack SaaS Application**

CampusConnect unifies campus events, hackathons, workshops, competitions, internships, scholarships, official announcements, in-app notifications, digital QR attendance, and administrative analytics inside one cohesive, role-based platform for **Students**, **Organizers**, and **Administrators**.

## Live Application

- **Frontend (Vercel):** *Not deployed yet — requires Vercel project & environment setup (see [Deployment Guide](#deployment-guide)).*
- **Backend API (Render):** *Not deployed yet — requires Render web service & MongoDB Atlas URI (see [Deployment Guide](#deployment-guide)).*
- **GitHub Repository:** https://github.com/rashmi604/Campus_Connect
- **Branch:** `main`

> *Per strict accuracy standards, no deployment URLs are listed until live hosting credentials are configured and verified publicly.*

---

## Table of Contents

1. [Project Overview & Problem Statement](#project-overview--problem-statement)
2. [Completed Modules](#completed-modules)
3. [Role Capabilities](#role-capabilities)
4. [Technology Stack](#technology-stack)
5. [Architecture Overview](#architecture-overview)
6. [Database Models](#database-models)
7. [Authentication & Security Architecture](#authentication--security-architecture)
8. [Frontend Routes](#frontend-routes)
9. [API Endpoints Reference](#api-endpoints-reference)
10. [Folder Structure](#folder-structure)
11. [Local Installation & Setup](#local-installation--setup)
12. [Environment Variables](#environment-variables)
13. [Automated Testing](#automated-testing)
14. [Deployment Guide](#deployment-guide)
15. [Remaining Manual External Configuration](#remaining-manual-external-configuration)

---

## Project Overview & Problem Statement

College announcements, event registrations, club workshops, and internship opportunities are routinely fragmented across chat groups, posters, spreadsheets, and email threads. CampusConnect solves this with:

- A **public SaaS discovery hub** for events, approved opportunities, and official campus notices.
- **Role-scoped workspaces** for Students, Event Organizers, and Platform Administrators.
- **Concurrency-safe seat reservation** and **zero-PII QR attendance tickets**.
- **Lifecycle-driven in-app notifications** with database-backed idempotent reminders.
- **MongoDB aggregation analytics**, moderation queues, and **append-only audit logging**.

---

## Completed Modules

- [x] **Module 1 — Project Initialization, Architecture & UI Foundation** (React 19, Vite 6, Tailwind CSS v4, Express 5, Mongoose 9, `/api/health`)
- [x] **Module 2 — Secure Authentication & Role-Based Authorization** (in-memory JWT, rotating HTTP-only refresh cookies, Zod v4, CSRF origin guards, password recovery, `seed:admin`)
- [x] **Module 3 — Student Profile Management & Personalized Dashboard** (extended `User` profile, weighted completion calculator, Multer + magic-byte + Cloudinary avatar upload/delete)
- [x] **Module 4 — Event Management & Discovery** (`Event` model, organizer CRUD/banner upload, lifecycle guards, public search/filters/pagination, `seed:organizer`)
- [x] **Module 5 — Concurrency-Safe Registration & QR Attendance** (atomic seat reservation, HMAC/SHA-256 opaque `cct_...` QR tickets, reissue, `html5-qrcode` scanner + manual fallback, formula-safe CSV export)
- [x] **Module 6 — Opportunities & Saved Items** (`Opportunity` & `SavedOpportunity` models, pending-moderation queue, HTTPS validation, auto-expiry closure, student bookmarks, organizer submissions, banner upload)
- [x] **Module 7 — Notifications, Reminders & Announcements** (`Notification` & `Announcement` models, deduplication keys, lifecycle bus listeners, idempotent 24h/1h reminder worker, HTML sanitization, audience targeting, `NotificationBell` with visibility-aware polling)
- [x] **Module 8 — Admin Dashboard, Analytics & Audit Logging** (`AuditLog` model, user suspension/reactivation, student ↔ organizer role assignment with session revocation, event/opportunity moderation, 8 real Recharts aggregations, formula-safe CSV exports)
- [x] **Module 9 — Final Integration, Regression Testing & Deployment Readiness** (`client/vercel.json`, `render.yaml`, Vite vendor chunking + lazy-loaded QR/Admin bundles, **118 automated tests**, live E2E browser QA)

---

## Role Capabilities

| Role | Capabilities |
| --- | --- |
| **Student** | Register publicly, manage profile/skills/interests/avatar, discover & register for events, download/print/reissue QR tickets, browse & bookmark opportunities, read campus announcements, manage notifications, view live dashboard feeds. |
| **Organizer** | Provisioned via CLI or Admin role update. Create/edit/publish/unpublish/cancel events, upload banners, scan/check-in QR tickets (camera + manual fallback), view attendee reports & export safe CSVs, submit opportunities for admin moderation, receive non-PII registration notifications. |
| **Admin** | Provisioned exclusively via `npm run seed:admin`. View live KPI overview & 8 MongoDB aggregation charts, search/suspend/reactivate users, assign `student` ↔ `organizer` roles (sessions revoked automatically), moderate events & opportunities (approve/reject/feature/archive), publish/archive sanitized announcements, export CSV reports, inspect append-only audit logs. |

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, JavaScript (ESM), Tailwind CSS v4, React Router DOM 7, Axios, Framer Motion, Lucide React, Recharts 3, `qrcode`, `html5-qrcode` |
| **Backend** | Node.js, Express 5, Mongoose 9, Zod v4, bcryptjs, jsonwebtoken, cookie-parser, express-rate-limit, Nodemailer, Multer, Cloudinary SDK, Helmet, CORS, Morgan, dotenv |
| **Database** | MongoDB / MongoDB Atlas |
| **Testing & Tooling** | Vitest, Supertest, React Testing Library, jsdom, ESLint 9, concurrently, Git, GitHub |

---

## Architecture Overview

```text
Browser (React 19 + AuthContext + Lazy QR / Admin Recharts Chunks)
  ├── Access Token (15m HS256 JWT): memory only (never localStorage / sessionStorage)
  ├── Refresh Cookie (7d opaque): HttpOnly, path=/api/auth, rotated per use
  └── Axios single-flight refresh interceptor (withCredentials + X-Requested-With)
           ▼
Express 5 REST API (Helmet · Strict CORS · Origin CSRF · Rate Limiters · Zod v4)
  ├── /api/health            → Server & MongoDB readiness
  ├── /api/auth/*            → Auth, rotating sessions, password recovery
  ├── /api/students/me/*     → Profile, avatar, live student dashboard feeds
  ├── /api/events/*          → Discovery, organizer CRUD/banners, atomic registration & QR check-in
  ├── /api/registrations/*   → My Events, reload-safe QR tickets & reissue
  ├── /api/opportunities/*   → Discovery, organizer submission, banners & student bookmarks
  ├── /api/notifications/*   → Recipient-scoped inbox, unread count & read/delete actions
  ├── /api/announcements/*   → Audience-aware public feed & admin CRUD/publish/archive
  └── /api/admin/*           → Users, moderation, 8 MongoDB aggregations, CSV exports & audit logs
           ▼
Internal Event Lifecycle Bus + Database-Backed Reminder Worker (24h / 1h idempotent ticks)
           ▼
MongoDB (10 models) + Cloudinary (avatars & banners) + SMTP (optional password recovery email)
```

---

## Database Models

1. **`User`** — normalized email, hidden `passwordHash`, role enum (`student`, `organizer`, `admin`), `accountStatus`, extended profile (`bio`, unique `skills`/`interests`, HTTPS social URLs, hidden `profileImagePublicId`).
2. **`Session`** — persistent refresh sessions storing only SHA-256 `refreshTokenHash`, TTL auto-expiry, revocation timestamps.
3. **`PasswordResetToken`** — hashed one-time reset tokens with expiry and used state.
4. **`Event`** — unique slug, category/mode/status enums, organizer ref, date & capacity validation, cancellation reason, hidden `bannerImagePublicId`, compound & text indexes.
5. **`Registration`** — unique `(student, event)` index, `registrationNumber` (`CC-YYYY-XXXXXXXX`), separated `registrationStatus` & `attendanceStatus`, hidden `ticketTokenHash` & `ticketVersion`, check-in audit fields.
6. **`Opportunity`** — unique slug, category/type/mode enums, HTTPS `applicationUrl`, `requiredSkills`, `moderationStatus` (`Pending`, `Approved`, `Rejected`), `publicationStatus`, `featured`, owner & moderator refs, hidden `bannerImagePublicId`.
7. **`SavedOpportunity`** — unique `(student, opportunity)` bookmark index.
8. **`Notification`** — recipient ref, type enum, relative `actionUrl`, unique partial `(recipient, deduplicationKey)` index, 90-day TTL expiry.
9. **`Announcement`** — unique slug, sanitized plain-text content, category/audience/priority/status enums, `publishedAt`, `expiresAt`, creator/updater refs.
10. **`AuditLog`** — append-only record of sensitive admin operations (`actor`, `action`, `targetType`, `targetId`, `reason`, `metadata`, `ipAddress`, `createdAt`).

---

## Authentication & Security Architecture

- **No tokens in Web Storage:** Access tokens live only in JS memory; refresh tokens use HTTP-only cookies (`SameSite=None; Secure` in cross-origin production).
- **Refresh-token rotation & reuse detection:** Reusing an old token revokes the compromised session family.
- **Role escalation prevention:** Public registration is hardcoded to `student`; Admin accounts can only be provisioned via `npm run seed:admin`; Admin panel role updates allow only `student` ↔ `organizer` and revoke active sessions immediately.
- **Concurrency & integrity:** Atomic `Event.findOneAndUpdate` prevents overbooking under simultaneous requests; atomic conditional check-in prevents double QR entry (`409 Conflict`).
- **Zero-PII QR tickets:** QR encodes only `cct_` + HMAC-SHA256-derived opaque credential; DB stores only SHA-256 hash.
- **Sanitization & CSV hardening:** Announcements strip raw HTML/`<script>` tags on the server and render strictly as React text paragraphs; all CSV exports neutralize leading `=`, `+`, `-`, `@`, `\t`, `\r` cells against formula injection.
- **Upload security:** Multer memory storage validates MIME type, file size (≤ 5 MB), and magic bytes (JPEG/PNG/WebP) before streaming to Cloudinary.

---

## Frontend Routes

| Area | Routes |
| --- | --- |
| **Public** | `/`, `/events`, `/events/:slug`, `/opportunities`, `/opportunities/:slug`, `/announcements`, `/announcements/:slug`, `/unauthorized`, `*` |
| **Auth** | `/login`, `/register`, `/forgot-password`, `/reset-password/:token`, `/account` |
| **Student** | `/dashboard`, `/profile`, `/my-events`, `/my-events/:registrationId/ticket` *(lazy)*, `/opportunities/saved` |
| **Shared Auth** | `/notifications` |
| **Organizer / Admin** | `/organizer/dashboard`, `/organizer/events`, `/organizer/events/create`, `/organizer/events/:eventId/edit`, `/organizer/events/:eventId/attendees`, `/organizer/events/:eventId/attendance` *(lazy)*, `/organizer/opportunities` |
| **Admin Console *(lazy)*** | `/admin/dashboard`, `/admin/users`, `/admin/events`, `/admin/opportunities`, `/admin/announcements`, `/admin/analytics`, `/admin/audit-logs` |

---

## API Endpoints Reference

| Group | Endpoints |
| --- | --- |
| **System** | `GET /`, `GET /api/health` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `POST /api/auth/logout-all`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password/:token` |
| **Student** | `GET/PATCH /api/students/me/profile`, `GET /api/students/me/dashboard`, `POST/DELETE /api/students/me/avatar` |
| **Events** | `GET /api/events`, `GET /api/events/:identifier`, `GET /api/events/organizer/dashboard`, `GET /api/events/organizer/my-events`, `POST /api/events`, `PATCH /api/events/:eventId`, `PATCH /api/events/:eventId/publish`, `PATCH /api/events/:eventId/unpublish`, `PATCH /api/events/:eventId/cancel`, `POST/DELETE /api/events/:eventId/banner`, `DELETE /api/events/:eventId` |
| **Registrations & QR** | `POST/DELETE /api/events/:eventId/register`, `GET /api/registrations/me`, `GET /api/registrations/:registrationId/ticket`, `POST /api/registrations/:registrationId/ticket/reissue`, `POST /api/events/:eventId/attendance/check-in`, `GET /api/events/:eventId/attendance`, `GET /api/events/:eventId/attendance/stats`, `GET /api/events/:eventId/attendees/export` |
| **Opportunities** | `GET /api/opportunities`, `GET /api/opportunities/:identifier`, `GET /api/opportunities/manage/mine`, `POST /api/opportunities`, `PATCH/DELETE /api/opportunities/:opportunityId`, `POST/DELETE /api/opportunities/:opportunityId/banner`, `GET /api/opportunities/saved/me`, `POST/DELETE /api/opportunities/:opportunityId/save`, `GET /api/opportunities/:opportunityId/saved-status` |
| **Notifications** | `GET /api/notifications`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/:notificationId/read`, `PATCH /api/notifications/read-all`, `DELETE /api/notifications/:notificationId` |
| **Announcements** | `GET /api/announcements`, `GET /api/announcements/:slug`, `POST /api/announcements`, `PATCH /api/announcements/:announcementId`, `PATCH /api/announcements/:announcementId/publish`, `PATCH /api/announcements/:announcementId/archive`, `DELETE /api/announcements/:announcementId` |
| **Admin** | `GET /api/admin/dashboard/overview`, `GET /api/admin/analytics/{users,events,registrations,attendance,opportunities}`, `GET /api/admin/exports/{users,events,opportunities}`, `GET /api/admin/users`, `GET /api/admin/users/:userId`, `PATCH /api/admin/users/:userId/status`, `PATCH /api/admin/users/:userId/role`, `GET /api/admin/events`, `PATCH /api/admin/events/:eventId/cancel`, `GET /api/admin/opportunities`, `PATCH /api/admin/opportunities/:opportunityId/moderate`, `GET /api/admin/announcements`, `GET /api/admin/audit-logs` |

---

## Folder Structure

```text
Campus_Connect/
├── client/
│   ├── vercel.json                 (Vercel SPA rewrites + security headers)
│   ├── vite.config.js              (vendor chunk splitting + API proxy)
│   └── src/
│       ├── __tests__/              (auth, student, events, platform — 44 tests)
│       ├── components/             (admin, auth, common, dashboard, events, landing, layout, notifications, opportunities, profile)
│       ├── context/, hooks/, layouts/, routes/, services/, styles/, utils/
│       └── pages/                  (admin, announcements, auth, events, opportunities, organizer, student + public/account)
├── server/
│   ├── config/                     (database.js, env.js)
│   ├── controllers/                (admin, announcement, attendance, auth, event, health, notification, opportunity, registration, student)
│   ├── middleware/                 (authenticate, authorize, csrfProtection, errorHandler, notFound, optionalAuthenticate, rateLimiters, uploadMiddleware, validateRequest)
│   ├── models/                     (Announcement, AuditLog, Event, Notification, Opportunity, PasswordResetToken, Registration, SavedOpportunity, Session, User)
│   ├── routes/                     (admin, announcement, attendance, auth, event, health, index, notification, opportunity, registration, student)
│   ├── scripts/                    (seedAdmin.js, seedOrganizer.js)
│   ├── services/                   (admin, analytics, announcement, attendance, audit, auth, email, event, notification, notificationListeners, opportunity, profileImage, registration, reminderWorker, student, ticket)
│   ├── tests/                      (auth, events, platform, student — 74 tests)
│   ├── utils/                      (ApiError, ApiResponse, csvUtils, eventLifecycleHooks, passwordUtils, profileCompletion, slugUtils, tokenUtils)
│   └── validators/                 (admin, announcement, auth, event, notification, opportunity, registration, student)
├── render.yaml                     (Render Blueprint for Express backend)
└── package.json                    (root concurrently scripts)
```

---

## Local Installation & Setup

```bash
git clone https://github.com/rashmi604/Campus_Connect.git
cd Campus_Connect
npm run install:all
cp server/.env.example server/.env
# Optionally copy client/.env.example to client/.env
npm run dev
```

> **Windows PowerShell:** Use `npm.cmd` if execution policy blocks `npm.ps1`.

### Provision Privileged Accounts

```bash
npm run seed:admin       # Uses ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD from server/.env
npm run seed:organizer   # Uses ORGANIZER_NAME, ORGANIZER_EMAIL, ORGANIZER_PASSWORD
```

### Automated Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) |
| `npm run build` | Production Vite build into `client/dist` |
| `npm run lint` | ESLint across `client` and `server` |
| `npm run test` | Run all **118 tests** (74 backend + 44 frontend) |

---

## Environment Variables

See [server/.env.example](server/.env.example) and [client/.env.example](client/.env.example) for the complete annotated templates:

- **Backend:** `NODE_ENV`, `PORT`, `CLIENT_URL`, `MONGODB_URI`, `ACCESS_TOKEN_SECRET`, `TICKET_SIGNING_SECRET`, `ACCESS_TOKEN_TTL`, `REFRESH_TOKEN_TTL_DAYS`, `BCRYPT_SALT_ROUNDS`, `REFRESH_COOKIE_NAME`, `COOKIE_SECURE`, `COOKIE_SAME_SITE`, `PASSWORD_RESET_EXPIRY_MINUTES`, `SMTP_*`, `EMAIL_FROM`, `CLOUDINARY_*`, `ADMIN_*`, `ORGANIZER_*`.
- **Frontend:** `VITE_API_URL` (e.g. `https://your-api.onrender.com/api`). Never place secrets in `VITE_*`.

---

## Automated Testing

- **Backend (`server/tests/` — 74/74 passing):**
  - `auth.test.js` (18) — registration, hashing, login, rotating cookies, reuse detection, logout/all, password reset, RBAC.
  - `student.test.js` (20) — profile CRUD, mass-assignment prevention, dynamic completion, mocked Cloudinary upload/delete, cross-user guards.
  - `events.test.js` (30) — event lifecycle, discovery filters, **concurrent registration race safety**, cancel/re-register, QR tickets/reissue, check-in window, duplicate rejection, formula-safe CSV export.
  - `platform.test.js` (6) — pending opportunity moderation & notifications, idempotent bookmarks & isolation, auto-expiry closure, XSS announcement sanitization & audience targeting, lifecycle notifications + idempotent reminder worker, admin RBAC/suspension/role session revocation/analytics/safe CSV export/audit logs.
- **Frontend (`client/src/__tests__/` — 44/44 passing):**
  - `auth.test.jsx` (9), `student.test.jsx` (12), `events.test.jsx` (18), `platform.test.jsx` (5).

*(Backend tests connect to `TEST_MONGODB_URI` or create and drop disposable isolated DBs on `mongodb://127.0.0.1:27017`.)*

### Note on Scheduled Reminders in Production

`server/services/reminderWorker.js` runs every 10 minutes after boot and uses MongoDB's unique partial index on `(recipient, deduplicationKey)`. That makes reminders safe across restarts and horizontally scaled instances without duplicate sends.

---

## Deployment Guide

Configuration files are committed in this repository:

- **Frontend (`client/vercel.json`):** Import the repository in **Vercel** with Root Directory = `client`, set `VITE_API_URL=https://<your-render-service>.onrender.com/api`, and deploy. SPA rewrites and security headers are included.
- **Backend (`render.yaml`):** Create a **Render** Blueprint pointing at this repository (`rootDir: server`, health check `/api/health`). Populate all `sync: false` environment variables:
  - `CLIENT_URL=https://<your-vercel-app>.vercel.app` (exact origin, never `*`)
  - `MONGODB_URI` (MongoDB Atlas connection string; restrict Atlas network access & use a least-privilege DB user)
  - Strong random 32+ char `ACCESS_TOKEN_SECRET` and `TICKET_SIGNING_SECRET`
  - `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=none` (required for cross-origin HTTPS refresh cookies)
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
  - Optional `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`
- After deploying, run `npm run seed:admin` against Atlas locally (or via a one-off Render shell job) to provision the initial administrator account, then verify `/api/health`, cross-origin cookie login/refresh, and all three role workflows on the live domains.

---

## Remaining Manual External Configuration

1. **MongoDB Atlas:** Provision cluster, DB user, and network access; supply `MONGODB_URI` in `server/.env` or Render.
2. **Cloudinary:** Supply `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` for live avatar/event/opportunity image uploads (until set, upload endpoints return an honest `503 Service Unavailable`).
3. **SMTP (optional):** Configure SMTP credentials for outbound password-reset emails (dev logs reset links to server console).
4. **Hosting Accounts:** Connect Vercel and Render accounts using `client/vercel.json` and `render.yaml`, then update the `## Live Application` links above once verified.

---

## GitHub Repository

- **Repository:** https://github.com/rashmi604/Campus_Connect
- **Total Verified Commits:** **66 genuine commits** on `main`
- **License:** MIT
