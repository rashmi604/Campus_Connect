# CampusConnect

**Smart Campus Management Platform — MERN Stack**

CampusConnect is a full-stack portfolio project being built to give college students, organizers, and administrators one unified hub for campus events, hackathons, workshops, competitions, internships, and community opportunities.

> **Current Status:** **Module 1 Complete** — Project Initialization, Architecture & UI Foundation. Future modules (authentication, dashboards, event management, registrations, etc.) are intentionally not implemented yet.

---

## Table of Contents

1. [Project Introduction](#project-introduction)
2. [Problem Statement](#problem-statement)
3. [Project Objectives](#project-objectives)
4. [Implemented vs. Planned Features](#implemented-vs-planned-features)
5. [Technology Stack](#technology-stack)
6. [Architecture Overview](#architecture-overview)
7. [Folder Structure](#folder-structure)
8. [Prerequisites](#prerequisites)
9. [Installation Instructions](#installation-instructions)
10. [Environment Setup](#environment-setup)
11. [Development Commands](#development-commands)
12. [API Health Endpoint](#api-health-endpoint)
13. [Current Development Status](#current-development-status)
14. [Planned Modules](#planned-modules)
15. [GitHub Repository](#github-repository)

---

## Project Introduction

College life generates a constant stream of opportunities across departments, clubs, and external organizations. CampusConnect is being engineered as a modern, modular MERN monorepo with a clean SaaS interface and a scalable REST API backend to bring those opportunities together in one place.

---

## Problem Statement

Students frequently miss valuable campus events, hackathons, workshops, and internship deadlines because announcements are fragmented across chat groups, posters, spreadsheets, and email threads. Club organizers also lack a consistent workspace to publish listings and coordinate participation across campus.

---

## Project Objectives

- Establish a clean, modular MERN monorepo that separates frontend and backend concerns.
- Build a cohesive, accessible, responsive design system suitable for portfolio evaluation.
- Deliver a production-structured Express REST API with security middleware, request logging, centralized error handling, and real MongoDB Atlas readiness.
- Verify live frontend-to-backend communication with honest reporting of server and database states.
- Maintain clean Git history with meaningful, incremental commits.

---

## Implemented vs. Planned Features

### Implemented in Module 1

- Monorepo structure with separate `client/` and `server/` packages.
- React 19 + Vite + Tailwind CSS v4 frontend foundation with ESLint 9.
- Reusable UI component library (`BrandMark`, `Badge`, `Button`, `Container`, `SectionHeading`, `FeatureCard`, `CTASection`, `LoadingState`, `SystemStatusCard`, `Navbar`, `Footer`, `MainLayout`, `NotFoundPage`).
- Responsive public landing page with navigation bar, hero section, platform capability cards, three-step workflow, clearly illustrative opportunity preview with category tabs, role overview, live API health panel, CTA section, and footer.
- Modular Express 5 backend with `helmet`, `cors`, `morgan`, JSON parsing, centralized `notFound` and `errorHandler` middleware, and environment configuration loader.
- Reusable Mongoose database connection utility supporting MongoDB Atlas (`MONGODB_URI`) that reports real connection status without faking connectivity.
- `GET /api/health` endpoint integrated with the React frontend via centralized Axios client (`client/src/services/api.js`) and `useApiHealth` hook.
- Root-level scripts using `concurrently` to run client and server together or independently.
- Environment templates (`.env.example`, `client/.env.example`, `server/.env.example`) and comprehensive `.gitignore`.

### Planned for Future Modules (Not Yet Implemented)

- User registration, login, JWT authentication, and password reset.
- Role-based workspaces for **Student**, **Organizer**, and **Admin**.
- Full Mongoose data models for users, events, registrations, and communities.
- Event CRUD, search, filtering, and opportunity bookmarking.
- Event registrations, QR attendance, notifications, and analytics.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, JavaScript (ESM), Tailwind CSS v4, React Router DOM 7, Axios, Lucide React, Framer Motion |
| **Backend** | Node.js, Express 5, REST API architecture, Mongoose 9, dotenv, CORS, Helmet, Morgan |
| **Database** | MongoDB / MongoDB Atlas (ready via `MONGODB_URI`) |
| **Tooling** | npm, concurrently, ESLint 9, Git, GitHub |

---

## Architecture Overview

```text
Browser (React + Vite + Tailwind CSS)
   │  http://localhost:5173
   │  Axios client (VITE_API_URL or Vite /api proxy)
   ▼
Express REST API (Node.js)
   │  http://localhost:5000
   │  Helmet · CORS · Morgan · JSON Parser · Centralized Error Handler
   ├── GET /             → API welcome response
   └── GET /api/health   → Live server & MongoDB status
   ▼
Mongoose Connection Utility (server/config/database.js)
   └── MongoDB Atlas (via MONGODB_URI; reports "disconnected" if unconfigured)
```

---

## Folder Structure

```text
Campus_Connect/
├── client/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── Badge.jsx
│   │   │   │   ├── BrandMark.jsx
│   │   │   │   ├── Button.jsx
│   │   │   │   ├── CTASection.jsx
│   │   │   │   ├── Container.jsx
│   │   │   │   ├── FeatureCard.jsx
│   │   │   │   ├── LoadingState.jsx
│   │   │   │   ├── SectionHeading.jsx
│   │   │   │   └── SystemStatusCard.jsx
│   │   │   ├── landing/
│   │   │   │   ├── AboutSection.jsx
│   │   │   │   ├── FeaturesSection.jsx
│   │   │   │   ├── HeroSection.jsx
│   │   │   │   ├── HowItWorksSection.jsx
│   │   │   │   └── PlatformPreviewSection.jsx
│   │   │   └── layout/
│   │   │       ├── Footer.jsx
│   │   │       └── Navbar.jsx
│   │   ├── context/
│   │   ├── hooks/
│   │   │   └── useApiHealth.js
│   │   ├── layouts/
│   │   │   └── MainLayout.jsx
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx
│   │   │   └── NotFoundPage.jsx
│   │   ├── routes/
│   │   │   └── AppRoutes.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── styles/
│   │   │   └── index.css
│   │   ├── utils/
│   │   │   ├── cn.js
│   │   │   └── constants.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── config/
│   │   ├── database.js
│   │   └── env.js
│   ├── controllers/
│   │   └── healthController.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   └── notFound.js
│   ├── models/
│   ├── routes/
│   │   ├── healthRoutes.js
│   │   └── index.js
│   ├── services/
│   ├── utils/
│   │   ├── ApiError.js
│   │   └── ApiResponse.js
│   ├── .env.example
│   ├── app.js
│   ├── eslint.config.js
│   ├── package.json
│   └── server.js
│
├── .env.example
├── .gitignore
├── README.md
└── package.json
```

---

## Prerequisites

- **Node.js** v18.11+ (required for built-in `node --watch`) — developed and verified on Node v26.15.0
- **npm** v9+
- **Git**
- *(Optional for Module 1)* A **MongoDB Atlas** cluster URI or local MongoDB instance. The API starts cleanly and honestly reports `"database": "disconnected"` when `MONGODB_URI` is not yet configured.

---

## Installation Instructions

Clone the repository and install dependencies for the root, client, and server packages:

```bash
git clone https://github.com/rashmi604/Campus_Connect.git
cd Campus_Connect
npm run install:all
```

Or install each workspace individually:

```bash
npm install
npm --prefix client install
npm --prefix server install
```

> **Windows PowerShell note:** If script execution policy blocks `npm.ps1`, run `npm.cmd` instead (for example, `npm.cmd run dev`).

---

## Environment Setup

Copy the example environment templates into local `.env` files (ignored by Git):

```bash
# Backend configuration
cp server/.env.example server/.env

# Frontend configuration (optional locally — Vite proxy forwards /api to localhost:5000)
cp client/.env.example client/.env
```

### `server/.env`

| Variable | Description | Default / Example |
| --- | --- | --- |
| `NODE_ENV` | Runtime environment | `development` |
| `PORT` | Express server port | `5000` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `MONGODB_URI` | MongoDB or MongoDB Atlas connection string | *(empty until configured)* |
| `JWT_SECRET` | Reserved for upcoming authentication module | *(not yet used in Module 1)* |

### `client/.env`

| Variable | Description | Default / Example |
| --- | --- | --- |
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000/api` |

---

## Development Commands

### From Repository Root

| Command | Description |
| --- | --- |
| `npm run install:all` | Install dependencies for root, `client`, and `server` |
| `npm run dev` | Start Express backend and Vite frontend concurrently |
| `npm run dev:client` | Start only the frontend dev server |
| `npm run dev:server` | Start only the backend dev server (with `--watch`) |
| `npm run start:server` | Start the backend without watch mode |
| `npm run build` | Build the frontend for production into `client/dist` |
| `npm run lint` | Run ESLint across both `client` and `server` |

### Independent Package Execution

```bash
# Frontend only
cd client && npm run dev

# Backend only
cd server && npm run dev
```

---

## API Health Endpoint

**Endpoint:** `GET /api/health`

Reports the real runtime status of the Express API and Mongoose database connection.

### Example Response (when `MONGODB_URI` is not yet configured)

```json
{
  "success": true,
  "message": "CampusConnect API is running",
  "service": "CampusConnect API",
  "status": "degraded",
  "server": "online",
  "database": "disconnected",
  "databaseConfigured": false,
  "environment": "development",
  "uptime": 2.6,
  "timestamp": "2026-12-23T04:18:31.749Z"
}
```

When MongoDB connects successfully, `status` reports `"ok"` and `database` reports `"connected"`.

---

## Current Development Status

**Module 1 — Project Initialization, Architecture & UI Foundation**

- [x] Git repository initialized and connected to `origin/main`
- [x] React + Vite + Tailwind CSS v4 frontend initialized
- [x] Express 5 + Mongoose 9 backend initialized
- [x] MongoDB Atlas-compatible connection utility implemented
- [x] Environment templates and `.gitignore` configured
- [x] Design system tokens and reusable UI components established
- [x] Responsive SaaS landing page implemented
- [x] Frontend-backend Axios health check integrated with live state handling
- [x] Root `concurrently` scripts and README documentation completed
- [x] ESLint checks and production frontend build verified

---

## Planned Modules

1. **Module 1 (Complete):** Project Initialization, Architecture & UI Foundation
2. **Module 2 (Planned):** Authentication, User Models & Role-Based Access (Student, Organizer, Admin)
3. **Module 3 (Planned):** Event & Opportunity Management (CRUD, Discovery, Search & Filtering)
4. **Module 4 (Planned):** Registrations, Activity Dashboards & Participation Workflows
5. **Module 5 (Planned):** Community Features, Notifications, Admin Oversight & Deployment

*(No live deployment URL is configured yet.)*

---

## GitHub Repository

- **Repository:** https://github.com/rashmi604/Campus_Connect
- **Clone URL:** `https://github.com/rashmi604/Campus_Connect.git`
- **Branch:** `main`
- **License:** MIT
