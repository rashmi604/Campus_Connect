# CampusConnect

**Smart Campus Management Platform — MERN Stack**

CampusConnect is a full-stack portfolio project built to give college students, event organizers, and administrators one unified hub for campus events, hackathons, workshops, competitions, seminars, and opportunities.

> **Current Status:** **Modules 1–5 Complete (Prompt 1 of 2)** — Complete Event Management, Concurrency-Safe Registration, Digital Tickets & QR Attendance, Organizer Dashboard, and Student Event Discovery (built on Module 1's architecture/UI foundation, Module 2's secure authentication & RBAC, and Module 3's student profile & personalized dashboard). Internships, saved opportunities, notifications, announcements, admin moderation/analytics, and production deployment are reserved for the final phase (Prompt 2 of 2).

---

## Table of Contents

1. [Project Introduction](#project-introduction)
2. [Problem Statement](#problem-statement)
3. [Implemented vs. Planned Features](#implemented-vs-planned-features)
4. [Technology Stack](#technology-stack)
5. [Architecture Overview](#architecture-overview)
6. [Routes Overview](#routes-overview)
7. [Folder Structure](#folder-structure)
8. [Prerequisites](#prerequisites)
9. [Installation Instructions](#installation-instructions)
10. [Environment Setup](#environment-setup)
11. [Cloudinary Image Configuration](#cloudinary-image-configuration)
12. [Admin & Organizer Provisioning](#admin--organizer-provisioning)
13. [Development & Test Commands](#development--test-commands)
14. [API Endpoints](#api-endpoints)
15. [Current Development Status](#current-development-status)
16. [Planned Final Phase](#planned-final-phase)
17. [GitHub Repository](#github-repository)

---

## Project Introduction

College life generates a constant stream of opportunities across departments, clubs, and external organizations. CampusConnect is engineered as a modular MERN monorepo with a clean SaaS interface and a security-focused Express 5 REST API.

---

## Problem Statement

Students frequently miss valuable campus events, hackathons, workshops, and competitions because announcements are fragmented across chat groups, posters, spreadsheets, and email threads. Organizers also lack a unified platform to publish listings, enforce seat limits safely, issue tamper-resistant digital tickets, and track live attendance.

---

## Implemented vs. Planned Features

### Implemented (Modules 1–5)

**Module 1 — Architecture & UI Foundation**
- Monorepo architecture with separate `client/` and `server/` packages.
- React 19 + Vite 6 + Tailwind CSS v4 design system, vendor chunk splitting, and reusable SaaS component library.
- Responsive public landing page with live `/api/health` status integration, Navbar, Footer, and 404 route.
- Express 5 backend with `helmet`, strict `cors`, `morgan`, centralized error handling, Mongoose Atlas-ready connection helper, and `concurrently` scripts.

**Module 2 — Secure Authentication & Role-Based Authorization**
- Mongoose models: `User`, `Session`, `PasswordResetToken` with indexes, TTL expiry, and hidden sensitive fields.
- Zod v4 request validation, bcrypt password hashing (12 rounds default, max 72 UTF-8 bytes), short-lived HS256 JWT access tokens in memory only (no Web Storage), and rotating SHA-256-hashed HTTP-only refresh cookies with reuse detection.
- CSRF `Origin`/`Referer` protection, rate limiters, Nodemailer/dev-log password recovery, `authenticate` & `authorize(...roles)` middleware, and `seed:admin` script.
- Frontend `AuthContext`, single-flight Axios refresh interceptor, `ProtectedRoute`/`PublicRoute`, dynamic `Navbar`, and auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password/:token`, `/account`, `/unauthorized`).

**Module 3 — Student Profile Management & Personalized Dashboard**
- Extended `User` schema with `bio` (max 300 chars), normalized unique `skills` & `interests` (max 15 each), HTTPS-only `linkedinUrl`/`githubUrl`/`portfolioUrl`, hidden `profileImagePublicId`, and `profileUpdatedAt`.
- Dynamic weighted profile completion calculator (`server/utils/profileCompletion.js`, 10 fields totaling 100%) returning `completionPercentage`, `completedFields`, `missingFields`, and targeted suggestions.
- Student-only REST APIs (`authenticate` + `authorize('student')`, strictly scoped to `req.user.id`): profile read/update, real DB dashboard overview, and Multer + Cloudinary avatar upload/delete with JPEG/PNG/WebP MIME + magic-byte validation (max 5 MB).
- Responsive SaaS `DashboardLayout`, `StudentDashboardPage` (`/dashboard`), and `StudentProfilePage` (`/profile`) with view/edit modes, unsaved-changes warnings, interactive `SkillsInput`/`InterestsInput`, HTTPS `SocialLinksForm`, and `ProfileImageUpload`.

**Module 4 — Event Management & Organizer / Discovery Workflows**
- Mongoose `Event` model with unique URL-friendly slugs, categories (`Technical`, `Hackathon`, `Workshop`, `Cultural`, `Sports`, `Seminar`, `Competition`, `Other`), modes (`Offline`, `Online`, `Hybrid`), statuses (`Draft`, `Published`, `Cancelled`, `Completed`), strict date/capacity validation, organizer ownership checks, safe lifecycle transitions, and cancellation reason tracking.
- Secure event banner upload/delete (`POST/DELETE /api/events/:eventId/banner`) reusing Multer + magic-byte + Cloudinary pipeline (max 5 MB, JPEG/PNG/WebP).
- CLI organizer provisioning script (`npm run seed:organizer`) preserving student-only public registration.
- Public event discovery API (`GET /api/events`) with search, category, mode, date range, sorting (`upcoming`, `recent`, `deadline`, `popular`), pagination, and detail lookup by ObjectId or slug with optional authentication.
- Organizer dashboard & event management UI (`/organizer/dashboard`, `/organizer/events`, `/organizer/events/create`, `/organizer/events/:eventId/edit`) with real DB statistics, multi-section form, draft save / save & publish, accessible confirmation & reason modals for cancel/delete, and reusable `Pagination`.
- Public discovery UI (`/events`, `/events/:slug`) with filter chips, search, live seat availability meter, cancelled-event notice, and quick links inside the student experience.

**Module 5 — Concurrency-Safe Registration, Digital Tickets & QR Attendance**
- Mongoose `Registration` model with unique `(student, event)` compound index, unique `registrationNumber` (`CC-YYYY-XXXXXXXX`), separate `registrationStatus` & `attendanceStatus`, and SHA-256-hashed ticket secret (`select: false`).
- Atomic conditional `Event.findOneAndUpdate` seat reservation (`$expr: { $lt: ['$registeredCount', '$capacity'] }`) with automatic rollback on `E11000` race or write failure — preventing overbooking even under concurrent standalone-MongoDB requests.
- Atomic cancellation releasing seats exactly once, preserving historical records, and blocking cancellation after check-in or event start.
- HMAC-SHA256-derived opaque QR credentials (`cct_...`, zero PII encoded) with SHA-256 server verification, reload-safe ticket retrieval, versioned reissue (`POST .../ticket/reissue`) that revokes old QRs immediately, and printable `@media print` ticket view (`/my-events/:registrationId/ticket`, lazy-loaded).
- Dedicated QR attendance scanner page (`/organizer/events/:eventId/attendance`, lazy-loaded `html5-qrcode`) with camera scanning, permission-denial fallback, manual ticket entry, atomic duplicate check-in rejection (`409 Conflict`), live attendance percentage, attendee report (`/organizer/events/:eventId/attendees`), and CSV export (`GET /api/events/:eventId/attendees/export`) hardened against formula injection.
- Internal lifecycle hook bus (`server/utils/eventLifecycleHooks.js`) emitting `event.published`, `event.cancelled`, `registration.confirmed`, `registration.cancelled`, and `attendance.checked_in` events for future notifications.
- **107 automated tests passing:** 68 backend MongoDB integration tests (`auth.test.js` 18 + `student.test.js` 20 + `events.test.js` 30 incl. concurrent registration race) and 39 frontend Vitest/RTL tests (`auth.test.jsx` 9 + `student.test.jsx` 12 + `events.test.jsx` 18).

### Planned for Final Phase (Prompt 2 of 2 — Not Yet Implemented)

- Internship opportunities management & saved/bookmarked opportunities.
- Notification center & campus announcements.
- Admin moderation dashboard & platform-wide analytics.
- Final production deployment.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, JavaScript (ESM), Tailwind CSS v4, React Router DOM 7, Axios, Lucide React, Framer Motion, `qrcode`, `html5-qrcode` |
| **Backend** | Node.js, Express 5, Mongoose 9, Zod v4, bcryptjs, jsonwebtoken, cookie-parser, express-rate-limit, Nodemailer, Multer, Cloudinary SDK, Helmet, CORS, Morgan, dotenv |
| **Database** | MongoDB / MongoDB Atlas |
| **Testing & Tooling** | Vitest, Supertest, React Testing Library, jsdom, ESLint 9, concurrently, Git, GitHub |

---

## Architecture Overview

```text
Browser (React 19 + AuthContext + Lazy QR Modules)
  ├── Access Token (15m JWT): memory only (never localStorage / sessionStorage)
  ├── Refresh Cookie (7d opaque): HttpOnly, path=/api/auth
  └── Axios single-flight refresh interceptor (withCredentials + X-Requested-With)
           ▼
Express 5 REST API
  ├── /api/health                 → Live server & MongoDB status
  ├── /api/auth/*                 → Auth, rotating sessions, password recovery
  ├── /api/students/me/*          → authenticate + authorize('student')
  ├── /api/events/*               → Public discovery, organizer CRUD/banners, student registration
  ├── /api/events/:eventId/*      → Organizer QR check-in, attendance stats/list & safe CSV export
  └── /api/registrations/*        → Student My Events, reload-safe QR ticket & reissue
           ▼
MongoDB (User · Session · PasswordResetToken · Event · Registration) + Cloudinary (avatars & banners)
```

---

## Routes Overview

| Route | Layout | Access | Description |
| --- | --- | --- | --- |
| `/` | `MainLayout` | Public | CampusConnect landing page & live health card |
| `/events` | `MainLayout` | Public | Browse, search, filter & sort published campus events |
| `/events/:slug` | `MainLayout` | Public | Event details, seat meter, registration & cancel actions |
| `/login` | `MainLayout` | Public only | Sign in (`student` → `/dashboard`, `organizer`/`admin` → `/organizer/dashboard`) |
| `/register` | `MainLayout` | Public only | Student registration (no role selector → `/dashboard`) |
| `/forgot-password` | `MainLayout` | Public only | Request password reset instructions |
| `/reset-password/:token` | `MainLayout` | Public | Set new password via one-time reset token |
| `/account` | `MainLayout` | Authenticated | Account summary & session sign-out controls |
| `/dashboard` | `DashboardLayout` | `student` only | Personalized student dashboard overview |
| `/profile` | `DashboardLayout` | `student` only | Profile view/edit, skills, interests, links, avatar |
| `/my-events` | `DashboardLayout` | `student` only | Upcoming, past & cancelled registered events |
| `/my-events/:registrationId/ticket` | `DashboardLayout` | `student` only | Printable digital QR ticket & credential reissue (lazy) |
| `/organizer/dashboard` | `DashboardLayout` | `organizer`, `admin` | Live organizer metrics & upcoming events overview |
| `/organizer/events` | `DashboardLayout` | `organizer`, `admin` | Manage drafts, published, cancelled & completed events |
| `/organizer/events/create` | `DashboardLayout` | `organizer`, `admin` | Multi-section event creation & banner form |
| `/organizer/events/:eventId/edit` | `DashboardLayout` | `organizer`, `admin` | Edit owned event, publish/unpublish & manage banner |
| `/organizer/events/:eventId/attendees` | `DashboardLayout` | `organizer`, `admin` | Attendee roster, filters & formula-safe CSV export |
| `/organizer/events/:eventId/attendance` | `DashboardLayout` | `organizer`, `admin` | Camera QR check-in scanner & manual fallback (lazy) |
| `/unauthorized` | `MainLayout` | Public | 403 access denied page |
| `*` | `MainLayout` | Public | 404 not found page |

---

## Folder Structure

```text
Campus_Connect/
├── client/
│   ├── vite.config.js          (vendor chunk splitting + API proxy)
│   └── src/
│       ├── __tests__/          (auth.test.jsx, student.test.jsx, events.test.jsx)
│       ├── components/
│       │   ├── auth/           (AuthLayout, InputField, PasswordInput, ProtectedRoute, PublicRoute)
│       │   ├── common/         (Badge, BrandMark, Button, CTASection, Container, FeatureCard, LoadingState, Pagination, SectionHeading, SystemStatusCard)
│       │   ├── dashboard/      (DashboardEmptyState, DashboardHeader, DashboardSidebar, ProfileCompletionCard, QuickActionCard, StudentProfileCard, WelcomeBanner)
│       │   ├── events/         (EventCard, EventStatusBadge)
│       │   ├── landing/        (AboutSection, FeaturesSection, HeroSection, HowItWorksSection, PlatformPreviewSection)
│       │   ├── layout/         (Footer, Navbar)
│       │   └── profile/        (InterestsInput, ProfileHeader, ProfileImageUpload, ProfileInformationForm, SkillsInput, SocialLinksForm, TagInput)
│       ├── context/            (AuthContext.jsx, authContextValue.js)
│       ├── hooks/              (useApiHealth.js, useAuth.js, useStudentDashboard.js, useStudentProfile.js)
│       ├── layouts/            (DashboardLayout.jsx, MainLayout.jsx)
│       ├── pages/
│       │   ├── auth/           (ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage)
│       │   ├── events/         (EventDetailsPage, EventsDiscoveryPage)
│       │   ├── organizer/      (OrganizerAttendancePage, OrganizerAttendeesPage, OrganizerDashboardPage, OrganizerEventFormPage, OrganizerEventsPage)
│       │   ├── student/        (EventTicketPage, MyEventsPage, StudentDashboardPage, StudentProfilePage)
│       │   └── AccountPage.jsx, LandingPage.jsx, NotFoundPage.jsx, UnauthorizedPage.jsx
│       ├── routes/             (AppRoutes.jsx)
│       ├── services/           (api.js, authService.js, eventService.js, studentService.js)
│       ├── styles/             (index.css — design tokens + @media print rules)
│       ├── test/               (setup.js)
│       └── utils/              (authValidation.js, cn.js, constants.js, eventConstants.js, studentValidation.js)
└── server/
    ├── config/                 (database.js, env.js)
    ├── controllers/            (attendanceController.js, authController.js, eventController.js, healthController.js, registrationController.js, studentController.js)
    ├── middleware/             (authenticate.js, authorize.js, csrfProtection.js, errorHandler.js, notFound.js, optionalAuthenticate.js, rateLimiters.js, uploadMiddleware.js, validateRequest.js)
    ├── models/                 (Event.js, PasswordResetToken.js, Registration.js, Session.js, User.js)
    ├── routes/                 (attendanceRoutes.js, authRoutes.js, eventRoutes.js, healthRoutes.js, index.js, registrationRoutes.js, studentRoutes.js)
    ├── scripts/                (seedAdmin.js, seedOrganizer.js)
    ├── services/               (attendanceService.js, authService.js, emailService.js, eventService.js, profileImageService.js, registrationService.js, studentService.js, ticketService.js)
    ├── tests/                  (auth.test.js, events.test.js, student.test.js)
    ├── utils/                  (ApiError.js, ApiResponse.js, csvUtils.js, eventLifecycleHooks.js, passwordUtils.js, profileCompletion.js, slugUtils.js, tokenUtils.js)
    └── validators/             (authValidators.js, eventValidators.js, registrationValidators.js, studentValidators.js)
```

---

## Prerequisites

- **Node.js** v18.11+ (verified on v26.15.0)
- **npm** v9+
- **MongoDB** (local MongoDB instance or **MongoDB Atlas** URI)
- *(Optional for live avatar & event banner uploads)* A **Cloudinary** account

---

## Installation Instructions

```bash
git clone https://github.com/rashmi604/Campus_Connect.git
cd Campus_Connect
npm run install:all
```

> **Windows PowerShell note:** Use `npm.cmd` if execution policy blocks `npm.ps1`.

---

## Environment Setup

Copy `server/.env.example` to `server/.env` (and optionally `client/.env.example` to `client/.env`):

```bash
cp server/.env.example server/.env
```

### `server/.env`

| Variable | Description | Default |
| --- | --- | --- |
| `NODE_ENV` | `development` / `production` / `test` | `development` |
| `PORT` | Express server port | `5000` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated (never `*`) | `http://localhost:5173` |
| `MONGODB_URI` | MongoDB / Atlas connection string | *(required for DB)* |
| `ACCESS_TOKEN_SECRET` | HS256 JWT signing secret (min 32 chars in prod) | *(ephemeral in dev)* |
| `TICKET_SIGNING_SECRET` | HMAC secret for QR ticket credentials (min 32 chars in prod) | *(derived from access secret in dev)* |
| `ACCESS_TOKEN_TTL` | Access token lifetime | `15m` |
| `REFRESH_TOKEN_TTL_DAYS` | Refresh session TTL in days | `7` |
| `REFRESH_COOKIE_NAME` | Refresh cookie name | `cc_refresh_token` |
| `COOKIE_SECURE` | HTTPS-only cookie flag (`true` in production) | `false` in dev / `true` in prod |
| `COOKIE_SAME_SITE` | `lax` / `strict` / `none` | `lax` |
| `BCRYPT_SALT_ROUNDS` | Bcrypt cost factor (4–15) | `12` |
| `PASSWORD_RESET_EXPIRY_MINUTES` | Reset link TTL in minutes | `15` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | Optional SMTP credentials | *(dev logs link if unset)* |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Required for live avatar & event banner upload/delete | *(returns `503` if unset)* |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used only by `seed:admin` | *(empty)* |
| `ORGANIZER_NAME`, `ORGANIZER_EMAIL`, `ORGANIZER_PASSWORD` | Used only by `seed:organizer` | *(empty)* |

---

## Cloudinary Image Configuration

Image binaries (student avatars and event banners) are **never** stored in MongoDB. To enable live uploads:

1. Create a Cloudinary account and copy your **Cloud Name**, **API Key**, and **API Secret**.
2. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `server/.env`.
3. Never put Cloudinary secrets in `client/.env`.

When Cloudinary credentials are missing, `POST /api/students/me/avatar` and `POST /api/events/:eventId/banner` return an honest `503 Service Unavailable` configuration error. Automated tests mock the Cloudinary service to verify validation, replacement, deletion, and unconfigured handling.

---

## Admin & Organizer Provisioning

Public registration is strictly **student-only**. Provision privileged accounts from the CLI:

```bash
npm run seed:admin
npm run seed:organizer
```

Both scripts require `MONGODB_URI` plus their respective `ADMIN_*` or `ORGANIZER_*` variables in `server/.env`. They enforce strong passwords, refuse duplicates, and never promote existing accounts with a different role.

---

## Development & Test Commands

| Command | Description |
| --- | --- |
| `npm run install:all` | Install root, client, and server dependencies |
| `npm run dev` | Run backend (`localhost:5000`) and frontend (`localhost:5173`) concurrently |
| `npm run build` | Build frontend for production into `client/dist` (with vendor chunking) |
| `npm run lint` | Run ESLint across `client` and `server` |
| `npm run test` | Run all **107 tests** (68 backend + 39 frontend) |
| `npm --prefix server run test` | Run backend Vitest + Supertest integration suite |
| `npm --prefix client run test` | Run frontend Vitest + React Testing Library suite |
| `npm run seed:admin` | Provision the initial admin user |
| `npm run seed:organizer` | Provision an initial organizer user |

Backend tests connect to `TEST_MONGODB_URI` if set, or create and drop a unique disposable DB on `mongodb://127.0.0.1:27017`.

---

## API Endpoints

### System & Authentication

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | API welcome message |
| `GET` | `/api/health` | Public | Live server & MongoDB status |
| `POST` | `/api/auth/register` | Public + Origin | Register `student`, start session |
| `POST` | `/api/auth/login` | Public + Origin | Login active user, set refresh cookie |
| `POST` | `/api/auth/refresh` | Refresh cookie + Origin | Rotate refresh token & detect reuse |
| `POST` | `/api/auth/logout` | Refresh cookie + Origin | Revoke current session, clear cookie |
| `POST` | `/api/auth/logout-all` | Bearer JWT + Origin | Revoke all active sessions |
| `GET` | `/api/auth/me` | Bearer JWT | Return safe authenticated user |
| `POST` | `/api/auth/forgot-password` | Public + Origin | Create hashed reset token, send email/dev-log |
| `POST` | `/api/auth/reset-password/:token` | Public + Origin | Update password, revoke all sessions |

### Student Profile & Dashboard

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/students/me/profile` | `student` JWT | Fetch own profile & dynamic completion |
| `PATCH` | `/api/students/me/profile` | `student` JWT + Origin | Partial profile update (strict allowlist) |
| `GET` | `/api/students/me/dashboard` | `student` JWT | Real DB overview, counts & completion |
| `POST` | `/api/students/me/avatar` | `student` JWT + Origin | Upload JPEG/PNG/WebP avatar (max 5 MB) |
| `DELETE` | `/api/students/me/avatar` | `student` JWT + Origin | Delete current avatar from Cloudinary & DB |

### Event Management & Discovery

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Public | Paginated discovery with search, category, mode, date & sort |
| `GET` | `/api/events/:identifier` | Public (optional JWT) | Details by ObjectId or slug; private fields for owner/confirmed student |
| `GET` | `/api/events/organizer/dashboard` | `organizer`/`admin` JWT | Live event, registration & attendance KPIs |
| `GET` | `/api/events/organizer/my-events` | `organizer`/`admin` JWT | Owned events with search, status/category filters & pagination |
| `POST` | `/api/events` | `organizer`/`admin` JWT + Origin | Create draft event |
| `PATCH` | `/api/events/:eventId` | `organizer`/`admin` JWT + Origin | Update owned event (capacity/date guards) |
| `PATCH` | `/api/events/:eventId/publish` | `organizer`/`admin` JWT + Origin | Validate & publish future event |
| `PATCH` | `/api/events/:eventId/unpublish` | `organizer`/`admin` JWT + Origin | Safely return eligible future event to draft |
| `PATCH` | `/api/events/:eventId/cancel` | `organizer`/`admin` JWT + Origin | Cancel event with optional reason, keep records |
| `POST` | `/api/events/:eventId/banner` | `organizer`/`admin` JWT + Origin | Upload JPEG/PNG/WebP banner (max 5 MB) |
| `DELETE` | `/api/events/:eventId/banner` | `organizer`/`admin` JWT + Origin | Remove banner from Cloudinary & DB |
| `DELETE` | `/api/events/:eventId` | `organizer`/`admin` JWT + Origin | Delete eligible draft without registrations |

### Registrations, Digital Tickets & QR Attendance

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events/:eventId/register` | `student` JWT + Origin | Atomic seat reservation & hashed ticket creation |
| `DELETE` | `/api/events/:eventId/register` | `student` JWT + Origin | Cancel registration & release seat exactly once |
| `GET` | `/api/registrations/me` | `student` JWT | Paginated upcoming/past/cancelled registrations |
| `GET` | `/api/registrations/:registrationId/ticket` | `student` JWT | Reload-safe digital ticket & opaque `cct_...` QR credential |
| `POST` | `/api/registrations/:registrationId/ticket/reissue` | `student` JWT + Origin | Bump ticket version & revoke prior QR code |
| `POST` | `/api/events/:eventId/attendance/check-in` | `organizer`/`admin` JWT + Origin | Atomic QR ticket check-in with window & duplicate guards |
| `GET` | `/api/events/:eventId/attendance` | `organizer`/`admin` JWT | Filtered attendee list & registration/check-in status |
| `GET` | `/api/events/:eventId/attendance/stats` | `organizer`/`admin` JWT | Live attendance counts & percentage |
| `GET` | `/api/events/:eventId/attendees/export` | `organizer`/`admin` JWT | Download CSV (hardened against formula injection) |

---

## Current Development Status

- [x] **Module 1:** Project Initialization, Architecture & UI Foundation (9 commits)
- [x] **Module 2:** Secure Authentication & Role-Based Authorization (12 commits)
- [x] **Module 3:** Student Profile Management & Personalized Dashboard (11 commits)
- [x] **Module 4 & 5 (Prompt 1 of 2):** Complete Event Management, Concurrency-Safe Registration, Digital Tickets & QR Attendance, Organizer Dashboard, Student Discovery & Documentation (18 commits — **50 genuine commits total**)

---

## Planned Final Phase

- **Prompt 2 of 2 (Planned):**
  - Internship opportunities management & saved opportunities.
  - Notification center & campus announcements.
  - Admin moderation panel & platform-wide analytics.
  - Final production deployment.

*(No live deployment URL is configured yet.)*

---

## GitHub Repository

- **Repository:** https://github.com/rashmi604/Campus_Connect
- **Clone URL:** `https://github.com/rashmi604/Campus_Connect.git`
- **Branch:** `main`
- **License:** MIT
