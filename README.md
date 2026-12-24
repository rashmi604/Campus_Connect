# CampusConnect

**Smart Campus Management Platform — MERN Stack**

CampusConnect is a full-stack portfolio project being built to give college students, organizers, and administrators one unified hub for campus events, hackathons, workshops, competitions, internships, and community opportunities.

> **Current Status:** **Module 3 Complete** — Student Profile Management & Personalized Dashboard (built on Module 1's architecture/UI foundation and Module 2's secure authentication & RBAC). Events, registrations, organizer/admin dashboards, QR attendance, notifications, and analytics belong to upcoming modules.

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
11. [Cloudinary Profile Image Configuration](#cloudinary-profile-image-configuration)
12. [Initial Admin Provisioning](#initial-admin-provisioning)
13. [Development & Test Commands](#development--test-commands)
14. [API Endpoints](#api-endpoints)
15. [Current Development Status](#current-development-status)
16. [Planned Modules](#planned-modules)
17. [GitHub Repository](#github-repository)

---

## Project Introduction

College life generates a constant stream of opportunities across departments, clubs, and external organizations. CampusConnect is engineered as a modular MERN monorepo with a clean SaaS interface and a security-focused Express REST API.

---

## Problem Statement

Students frequently miss valuable campus events, hackathons, workshops, and internship deadlines because announcements are fragmented across chat groups, posters, spreadsheets, and email threads. Organizers also lack a unified platform to publish listings and coordinate participation across campus.

---

## Implemented vs. Planned Features

### Implemented (Modules 1–3)

**Module 1 — Architecture & UI Foundation**
- Monorepo architecture with separate `client/` and `server/` packages.
- React 19 + Vite 6 + Tailwind CSS v4 design system and reusable SaaS component library.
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
- Student-only REST APIs (`authenticate` + `authorize('student')`, strictly scoped to `req.user.id`): profile read/update, real DB dashboard overview (zero fabricated event/registration counts), and Multer + Cloudinary avatar upload/delete with JPEG/PNG/WebP MIME + magic-byte validation (max 5 MB).
- Responsive SaaS `DashboardLayout` with desktop sidebar, mobile slide-over drawer, sticky header, `StudentDashboardPage` (`/dashboard`), and `StudentProfilePage` (`/profile`) with view/edit modes, unsaved-changes warnings, interactive `SkillsInput`/`InterestsInput` (Enter-key, dedupe, max 15), HTTPS `SocialLinksForm`, and `ProfileImageUpload` with preview/progress/replace/remove.
- Student login/registration now redirects directly to `/dashboard`; `Navbar` shows `Dashboard` for students and `My Account` for organizers/admins.
- **59 automated tests passing:** 38 backend MongoDB integration tests (`auth.test.js` + `student.test.js`) and 21 frontend Vitest/RTL tests (`auth.test.jsx` + `student.test.jsx`).

### Planned for Future Modules (Not Yet Implemented)

- Event CRUD, search, filtering, and opportunity bookmarking.
- Event registrations and QR attendance tracking.
- Organizer and Admin dashboards, notifications, announcements, and analytics.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, JavaScript (ESM), Tailwind CSS v4, React Router DOM 7, Axios, Lucide React, Framer Motion |
| **Backend** | Node.js, Express 5, Mongoose 9, Zod v4, bcryptjs, jsonwebtoken, cookie-parser, express-rate-limit, Nodemailer, Multer, Cloudinary SDK, Helmet, CORS, Morgan, dotenv |
| **Database** | MongoDB / MongoDB Atlas |
| **Testing & Tooling** | Vitest, Supertest, React Testing Library, jsdom, ESLint 9, concurrently, Git, GitHub |

---

## Architecture Overview

```text
Browser (React + AuthContext)
  ├── Access Token (15m JWT): memory only (never localStorage / sessionStorage)
  ├── Refresh Cookie (7d opaque): HttpOnly, path=/api/auth
  └── Axios single-flight refresh interceptor (withCredentials + X-Requested-With)
           ▼
Express 5 REST API
  ├── /api/health            → Live server & MongoDB status
  ├── /api/auth/*            → Auth, rotating sessions, password recovery
  └── /api/students/me/*     → authenticate + authorize('student')
                               ├── GET/PATCH profile (Zod v4 + mass-assignment protection)
                               ├── GET dashboard (real DB overview + weighted completion)
                               └── POST/DELETE avatar (Multer memory + magic bytes + Cloudinary)
           ▼
MongoDB (User · Session · PasswordResetToken) + Cloudinary (avatars)
```

---

## Routes Overview

| Route | Layout | Access | Description |
| --- | --- | --- | --- |
| `/` | `MainLayout` | Public | CampusConnect landing page & live health card |
| `/login` | `MainLayout` | Public only | Sign in (`student` → `/dashboard`, others → `/account`) |
| `/register` | `MainLayout` | Public only | Student registration (no role selector → `/dashboard`) |
| `/forgot-password` | `MainLayout` | Public only | Request password reset instructions |
| `/reset-password/:token` | `MainLayout` | Public | Set new password via one-time reset token |
| `/account` | `MainLayout` | Authenticated | Account summary & session sign-out controls |
| `/dashboard` | `DashboardLayout` | `student` only | Personalized student dashboard overview |
| `/profile` | `DashboardLayout` | `student` only | Profile view/edit, skills, interests, links, avatar |
| `/unauthorized` | `MainLayout` | Public | 403 access denied page |
| `*` | `MainLayout` | Public | 404 not found page |

---

## Folder Structure

```text
Campus_Connect/
├── client/src/
│   ├── __tests__/          (auth.test.jsx, student.test.jsx)
│   ├── components/
│   │   ├── auth/           (AuthLayout, InputField, PasswordInput, ProtectedRoute, PublicRoute)
│   │   ├── common/         (Badge, BrandMark, Button, CTASection, Container, FeatureCard, LoadingState, SectionHeading, SystemStatusCard)
│   │   ├── dashboard/      (DashboardEmptyState, DashboardHeader, DashboardSidebar, ProfileCompletionCard, QuickActionCard, StudentProfileCard, WelcomeBanner)
│   │   ├── landing/        (AboutSection, FeaturesSection, HeroSection, HowItWorksSection, PlatformPreviewSection)
│   │   ├── layout/         (Footer, Navbar)
│   │   └── profile/        (InterestsInput, ProfileHeader, ProfileImageUpload, ProfileInformationForm, SkillsInput, SocialLinksForm, TagInput)
│   ├── context/            (AuthContext.jsx, authContextValue.js)
│   ├── hooks/              (useApiHealth.js, useAuth.js, useStudentDashboard.js, useStudentProfile.js)
│   ├── layouts/            (DashboardLayout.jsx, MainLayout.jsx)
│   ├── pages/
│   │   ├── auth/           (ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage)
│   │   ├── student/        (StudentDashboardPage.jsx, StudentProfilePage.jsx)
│   │   ├── AccountPage.jsx, LandingPage.jsx, NotFoundPage.jsx, UnauthorizedPage.jsx
│   ├── routes/             (AppRoutes.jsx)
│   ├── services/           (api.js, authService.js, studentService.js)
│   ├── styles/             (index.css)
│   ├── test/               (setup.js)
│   └── utils/              (authValidation.js, cn.js, constants.js, studentValidation.js)
└── server/
    ├── config/             (database.js, env.js)
    ├── controllers/        (authController.js, healthController.js, studentController.js)
    ├── middleware/         (authenticate.js, authorize.js, csrfProtection.js, errorHandler.js, notFound.js, rateLimiters.js, uploadMiddleware.js, validateRequest.js)
    ├── models/             (PasswordResetToken.js, Session.js, User.js)
    ├── routes/             (authRoutes.js, healthRoutes.js, index.js, studentRoutes.js)
    ├── scripts/            (seedAdmin.js)
    ├── services/           (authService.js, emailService.js, profileImageService.js, studentService.js)
    ├── tests/              (auth.test.js, student.test.js)
    ├── utils/              (ApiError.js, ApiResponse.js, passwordUtils.js, profileCompletion.js, tokenUtils.js)
    └── validators/         (authValidators.js, studentValidators.js)
```

---

## Prerequisites

- **Node.js** v18.11+ (verified on v26.15.0)
- **npm** v9+
- **MongoDB** (local MongoDB instance or **MongoDB Atlas** URI)
- *(Optional for live avatar uploads)* A **Cloudinary** account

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
| `ACCESS_TOKEN_TTL` | Access token lifetime | `15m` |
| `REFRESH_TOKEN_TTL_DAYS` | Refresh session TTL in days | `7` |
| `REFRESH_COOKIE_NAME` | Refresh cookie name | `cc_refresh_token` |
| `COOKIE_SECURE` | HTTPS-only cookie flag (`true` in production) | `false` in dev / `true` in prod |
| `COOKIE_SAME_SITE` | `lax` / `strict` / `none` | `lax` |
| `BCRYPT_SALT_ROUNDS` | Bcrypt cost factor (4–15) | `12` |
| `PASSWORD_RESET_EXPIRY_MINUTES` | Reset link TTL in minutes | `15` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | Optional SMTP credentials | *(dev logs link if unset)* |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Required for live avatar upload/delete | *(returns `503` if unset)* |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used only by `seed:admin` | *(empty)* |

---

## Cloudinary Profile Image Configuration

Avatar binaries are **never** stored in MongoDB. To enable live uploads:

1. Create a Cloudinary account and copy your **Cloud Name**, **API Key**, and **API Secret**.
2. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `server/.env`.
3. Never put Cloudinary secrets in `client/.env`.

When Cloudinary credentials are missing, `POST /api/students/me/avatar` returns an honest `503 Service Unavailable` configuration error. Automated tests mock the Cloudinary service to verify validation, replacement, deletion, and unconfigured handling.

---

## Initial Admin Provisioning

```bash
npm --prefix server run seed:admin
```

Requires `MONGODB_URI`, `ADMIN_NAME`, `ADMIN_EMAIL`, and strong `ADMIN_PASSWORD` in `server/.env`. Refuses duplicates and never promotes existing non-admin users.

---

## Development & Test Commands

| Command | Description |
| --- | --- |
| `npm run install:all` | Install root, client, and server dependencies |
| `npm run dev` | Run backend (`localhost:5000`) and frontend (`localhost:5173`) concurrently |
| `npm run build` | Build frontend for production into `client/dist` |
| `npm run lint` | Run ESLint across `client` and `server` |
| `npm run test` | Run all 38 backend + 21 frontend tests |
| `npm --prefix server run test` | Run backend Vitest + Supertest integration suite |
| `npm --prefix client run test` | Run frontend Vitest + React Testing Library suite |
| `npm --prefix server run seed:admin` | Provision the initial admin user |

Backend tests connect to `TEST_MONGODB_URI` if set, or create and drop a unique disposable DB on `mongodb://127.0.0.1:27017`.

---

## API Endpoints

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
| `GET` | `/api/students/me/profile` | `student` JWT | Fetch own profile & dynamic completion |
| `PATCH` | `/api/students/me/profile` | `student` JWT + Origin | Partial profile update (strict allowlist) |
| `GET` | `/api/students/me/dashboard` | `student` JWT | Real DB overview, counts & completion |
| `POST` | `/api/students/me/avatar` | `student` JWT + Origin | Upload JPEG/PNG/WebP avatar (max 5 MB) |
| `DELETE` | `/api/students/me/avatar` | `student` JWT + Origin | Delete current avatar from Cloudinary & DB |

---

## Current Development Status

- [x] **Module 1:** Project Initialization, Architecture & UI Foundation (9 commits)
- [x] **Module 2:** Secure Authentication & Role-Based Authorization (12 commits)
- [x] **Module 3:** Student Profile Management & Personalized Dashboard (11 commits)

---

## Planned Modules

4. **Module 4 (Planned):** Event & Opportunity Management (CRUD, Discovery, Search & Filtering)
5. **Module 5 (Planned):** Registrations, QR Attendance, Organizer/Admin Dashboards & Deployment

*(No live deployment URL is configured yet.)*

---

## GitHub Repository

- **Repository:** https://github.com/rashmi604/Campus_Connect
- **Clone URL:** `https://github.com/rashmi604/Campus_Connect.git`
- **Branch:** `main`
- **License:** MIT
