# CampusConnect

**Smart Campus Management Platform — MERN Stack**

CampusConnect is a full-stack portfolio project being built to give college students, organizers, and administrators one unified hub for campus events, hackathons, workshops, competitions, internships, and community opportunities.

> **Current Status:** **Module 2 Complete** — Secure Authentication & Role-Based Authorization (built on top of Module 1's architecture & UI foundation). Dashboards, event management, registrations, and notifications belong to upcoming modules.

---

## Table of Contents

1. [Project Introduction](#project-introduction)
2. [Problem Statement](#problem-statement)
3. [Implemented vs. Planned Features](#implemented-vs-planned-features)
4. [Technology Stack](#technology-stack)
5. [Authentication & Security Architecture](#authentication--security-architecture)
6. [Folder Structure](#folder-structure)
7. [Prerequisites](#prerequisites)
8. [Installation Instructions](#installation-instructions)
9. [Environment Setup](#environment-setup)
10. [Initial Admin Provisioning](#initial-admin-provisioning)
11. [Development & Test Commands](#development--test-commands)
12. [API Endpoints](#api-endpoints)
13. [Current Development Status](#current-development-status)
14. [Planned Modules](#planned-modules)
15. [GitHub Repository](#github-repository)

---

## Project Introduction

College life generates a constant stream of opportunities across departments, clubs, and external organizations. CampusConnect is engineered as a modular MERN monorepo with a clean SaaS interface and a security-focused Express REST API.

---

## Problem Statement

Students frequently miss valuable campus events, hackathons, workshops, and internship deadlines because announcements are fragmented across chat groups, posters, spreadsheets, and email threads. Organizers also lack a unified platform to publish listings and coordinate participation across campus.

---

## Implemented vs. Planned Features

### Implemented (Module 1 + Module 2)

**Module 1 — Architecture & UI Foundation**
- Monorepo architecture with separate `client/` and `server/` packages.
- React 19 + Vite 6 + Tailwind CSS v4 design system and reusable SaaS component library.
- Responsive landing page with Navbar, Hero, Feature cards, How It Works, illustrative Platform Preview, About & role cards, Live API Health Check panel, CTA banner, Footer, and 404 route.
- Express 5 backend with `helmet`, `cors` (strict origin list + credentials), `morgan`, JSON parsing, centralized `notFound` / `errorHandler` middleware, Mongoose Atlas-ready connection helper, and `GET /api/health`.
- Root `concurrently` scripts and environment templates.

**Module 2 — Secure Authentication & Role-Based Authorization**
- Mongoose models: `User`, `Session`, and `PasswordResetToken` with indexes, TTL expiry, and hidden sensitive fields.
- Zod v4 backend request validation, bcrypt password hashing (configurable rounds, max 72 UTF-8 bytes), and strong password policy.
- Short-lived JWT access tokens (`15m`, HS256, issuer/audience/session-bound) kept strictly in frontend memory (no `localStorage` / `sessionStorage`).
- Cryptographically random rotating refresh tokens stored as SHA-256 hashes inside persistent MongoDB sessions and delivered via HTTP-only cookies.
- Atomic refresh-token rotation with reuse detection (replaying a rotated token revokes the entire session immediately).
- CSRF origin/referer validation, strict credentialed CORS, and per-route rate limiters.
- Full auth endpoints: register (always `student`), login, refresh, logout, logout-all, current user (`GET /api/auth/me`), forgot password (Nodemailer SMTP or dev-only console link), and reset password.
- Reusable `authenticate` and `authorize(...roles)` middleware (`student`, `organizer`, `admin`).
- Secure initial admin provisioning script (`server/scripts/seedAdmin.js`).
- Frontend `AuthContext`, single-flight Axios refresh interceptor, `ProtectedRoute` / `PublicRoute` guards, dynamic auth-aware `Navbar`, and pages: `/login`, `/register`, `/forgot-password`, `/reset-password/:token`, `/account`, `/unauthorized`.
- Automated Vitest suites: **18 backend integration tests** (Supertest + isolated MongoDB) and **9 frontend tests** (React Testing Library).

### Planned for Future Modules (Not Yet Implemented)

- Full **Student**, **Organizer**, and **Admin** dashboards.
- Event CRUD, search, filtering, and opportunity bookmarking.
- Event registrations, QR attendance, notifications, and analytics.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, JavaScript (ESM), Tailwind CSS v4, React Router DOM 7, Axios, Lucide React, Framer Motion |
| **Backend** | Node.js, Express 5, Mongoose 9, Zod v4, bcryptjs, jsonwebtoken, cookie-parser, express-rate-limit, Nodemailer, Helmet, CORS, Morgan, dotenv |
| **Database** | MongoDB / MongoDB Atlas |
| **Testing & Tooling** | Vitest, Supertest, React Testing Library, jsdom, ESLint 9, concurrently, Git, GitHub |

---

## Authentication & Security Architecture

```text
Browser (React + AuthContext)
  ├── Access Token (15m JWT): kept ONLY in JS memory (never Web Storage)
  ├── Refresh Cookie (7d opaque `<sessionId>.<secret>`): HttpOnly, path=/api/auth
  └── Axios single-flight interceptor: retries 401 once via POST /api/auth/refresh
           │  withCredentials: true + X-Requested-With: CampusConnect
           ▼
Express 5 API
  ├── Helmet · strict CORS (credentials: true) · Origin/Referer CSRF check
  ├── Rate limiters (auth, refresh, password reset) · Zod v4 validation
  ├── authenticate: verifies JWT + active Session + active User + passwordChangedAt
  └── authorize(...roles): enforces student / organizer / admin access server-side
           │
           ▼
MongoDB (User · Session · PasswordResetToken)
  ├── User.passwordHash: bcrypt (12 rounds default, select: false)
  ├── Session.refreshTokenHash: SHA-256 (atomic rotation + reuse revocation)
  └── PasswordResetToken.tokenHash: SHA-256 (one-time atomic consumption + TTL)
```

For cross-origin production deployments, set `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=none` in `server/.env` and ensure `CLIENT_URL` lists the exact HTTPS frontend origin(s).

---

## Folder Structure

```text
Campus_Connect/
├── client/
│   ├── src/
│   │   ├── __tests__/auth.test.jsx
│   │   ├── components/
│   │   │   ├── auth/       (AuthLayout, InputField, PasswordInput, ProtectedRoute, PublicRoute)
│   │   │   ├── common/     (Badge, BrandMark, Button, CTASection, Container, FeatureCard, LoadingState, SectionHeading, SystemStatusCard)
│   │   │   ├── landing/    (AboutSection, FeaturesSection, HeroSection, HowItWorksSection, PlatformPreviewSection)
│   │   │   └── layout/     (Footer, Navbar)
│   │   ├── context/        (AuthContext.jsx, authContextValue.js)
│   │   ├── hooks/          (useApiHealth.js, useAuth.js)
│   │   ├── layouts/        (MainLayout.jsx)
│   │   ├── pages/
│   │   │   ├── auth/       (ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage)
│   │   │   ├── AccountPage.jsx
│   │   │   ├── LandingPage.jsx
│   │   │   ├── NotFoundPage.jsx
│   │   │   └── UnauthorizedPage.jsx
│   │   ├── routes/         (AppRoutes.jsx)
│   │   ├── services/       (api.js, authService.js)
│   │   ├── styles/         (index.css)
│   │   ├── test/           (setup.js)
│   │   └── utils/          (authValidation.js, cn.js, constants.js)
│   ├── .env.example
│   └── vite.config.js
├── server/
│   ├── config/             (database.js, env.js)
│   ├── controllers/        (authController.js, healthController.js)
│   ├── middleware/         (authenticate.js, authorize.js, csrfProtection.js, errorHandler.js, notFound.js, rateLimiters.js, validateRequest.js)
│   ├── models/             (PasswordResetToken.js, Session.js, User.js)
│   ├── routes/             (authRoutes.js, healthRoutes.js, index.js)
│   ├── scripts/            (seedAdmin.js)
│   ├── services/           (authService.js, emailService.js)
│   ├── tests/              (auth.test.js)
│   ├── utils/              (ApiError.js, ApiResponse.js, passwordUtils.js, tokenUtils.js)
│   ├── validators/         (authValidators.js)
│   ├── .env.example
│   ├── app.js
│   ├── server.js
│   └── vitest.config.js
├── .env.example
├── .gitignore
├── README.md
└── package.json
```

---

## Prerequisites

- **Node.js** v18.11+ (developed and verified on Node v26.15.0)
- **npm** v9+
- **MongoDB** (local MongoDB instance or **MongoDB Atlas** URI) — required for authentication flows and backend integration tests.

---

## Installation Instructions

```bash
git clone https://github.com/rashmi604/Campus_Connect.git
cd Campus_Connect
npm run install:all
```

> **Windows PowerShell note:** If script execution policy blocks `npm.ps1`, use `npm.cmd` instead.

---

## Environment Setup

Copy the templates into local `.env` files (never commit real secrets):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env   # optional locally (Vite proxies /api to localhost:5000)
```

### `server/.env`

| Variable | Description | Default |
| --- | --- | --- |
| `NODE_ENV` | Runtime environment (`development` / `production` / `test`) | `development` |
| `PORT` | Express server port | `5000` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated (never `*`) | `http://localhost:5173` |
| `MONGODB_URI` | MongoDB or MongoDB Atlas connection URI | *(empty until configured)* |
| `ACCESS_TOKEN_SECRET` | Secret signing key for HS256 access tokens (min 32 chars in prod) | *(ephemeral in dev)* |
| `ACCESS_TOKEN_TTL` | Access token lifetime | `15m` |
| `REFRESH_TOKEN_TTL_DAYS` | Refresh session lifetime in days | `7` |
| `REFRESH_COOKIE_NAME` | HTTP-only refresh cookie name | `cc_refresh_token` |
| `COOKIE_SECURE` | Send cookie over HTTPS only (`true` in production) | `false` in dev / `true` in prod |
| `COOKIE_SAME_SITE` | Cookie SameSite policy (`lax` / `strict` / `none`) | `lax` |
| `BCRYPT_SALT_ROUNDS` | Bcrypt cost factor (4–15) | `12` |
| `PASSWORD_RESET_EXPIRY_MINUTES` | Reset link TTL in minutes | `15` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | Optional SMTP settings (dev logs reset URL if unset) | *(optional)* |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used only by `seed:admin` script | *(empty)* |

---

## Initial Admin Provisioning

Public registration always assigns the `student` role and rejects attempts to supply `role` or `accountStatus`. To provision the initial administrator account securely:

1. Configure `MONGODB_URI`, `ADMIN_NAME`, `ADMIN_EMAIL`, and a strong `ADMIN_PASSWORD` in `server/.env`.
2. Run:
   ```bash
   npm --prefix server run seed:admin
   ```
The script checks for duplicates, refuses to promote existing non-admin users, hashes the password, and never logs credentials.

---

## Development & Test Commands

| Command | Description |
| --- | --- |
| `npm run install:all` | Install root, client, and server dependencies |
| `npm run dev` | Run backend (`localhost:5000`) and frontend (`localhost:5173`) concurrently |
| `npm run dev:client` | Run only the frontend |
| `npm run dev:server` | Run only the backend (`node --watch`) |
| `npm run start:server` | Run backend without watch mode |
| `npm run build` | Production build (`client/dist`) |
| `npm run lint` | Run ESLint across `client` and `server` |
| `npm run test` | Run backend integration tests + frontend Vitest tests |
| `npm --prefix server run seed:admin` | Provision the initial administrator account |

Backend tests connect to `TEST_MONGODB_URI` if provided, or create a unique disposable database (`campusconnect_auth_test_<hex>`) on `mongodb://127.0.0.1:27017` and drop only that test database in `afterAll`.

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | API welcome message |
| `GET` | `/api/health` | Public | Live server & MongoDB connection status |
| `POST` | `/api/auth/register` | Public + Origin | Register a `student` account, start session, set refresh cookie |
| `POST` | `/api/auth/login` | Public + Origin | Authenticate active user, start session, set refresh cookie |
| `POST` | `/api/auth/refresh` | Refresh cookie + Origin | Atomically rotate refresh token and issue new access token |
| `POST` | `/api/auth/logout` | Refresh cookie + Origin | Revoke current session and clear refresh cookie |
| `POST` | `/api/auth/logout-all` | Bearer JWT + Origin | Revoke all active sessions for the current user |
| `GET` | `/api/auth/me` | Bearer JWT | Return safe current user profile |
| `POST` | `/api/auth/forgot-password` | Public + Origin | Generate hashed reset token and send email (generic response) |
| `POST` | `/api/auth/reset-password/:token` | Public + Origin | Verify token, update password, revoke all active sessions |

---

## Current Development Status

- [x] **Module 1:** Project Initialization, Architecture & UI Foundation (9 commits)
- [x] **Module 2:** Secure Authentication & Role-Based Authorization (10 commits)

---

## Planned Modules

3. **Module 3 (Planned):** Student, Organizer & Admin Dashboards
4. **Module 4 (Planned):** Event & Opportunity Management (CRUD, Discovery, Search & Filtering)
5. **Module 5 (Planned):** Registrations, QR Attendance, Notifications & Deployment

---

## GitHub Repository

- **Repository:** https://github.com/rashmi604/Campus_Connect
- **Clone URL:** `https://github.com/rashmi604/Campus_Connect.git`
- **Branch:** `main`
- **License:** MIT
