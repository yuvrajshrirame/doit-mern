<div align="center">
  <img src="https://raw.githubusercontent.com/yuvrajshrirame/doit-mern/main/frontend/public/logo.png" alt="do.it Logo" width="160" />

  <br />
  <br />

  # **do.it**
  **A Liquid Glass Habit Tracker. Build Streaks. Stay in the Zone.**

  <p align="center">
    <img src="https://img.shields.io/badge/React-19-0f1117?style=for-the-badge&logo=react&logoColor=%2306b6d4" alt="React" />
    <img src="https://img.shields.io/badge/React_Router-v7-0f1117?style=for-the-badge&logo=reactrouter&logoColor=%23f43f5e" alt="React Router" />
    <img src="https://img.shields.io/badge/Express.js-Backend-0f1117?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
    <img src="https://img.shields.io/badge/MongoDB-NoSQL-0f1117?style=for-the-badge&logo=mongodb&logoColor=%2310b981" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3.0-0f1117?style=for-the-badge&logo=tailwind-css&logoColor=%2306b6d4" alt="Tailwind" />
    <img src="https://img.shields.io/badge/Framer_Motion-Animations-0f1117?style=for-the-badge&logo=framer&logoColor=white" alt="Framer" />
    <img src="https://img.shields.io/badge/PWA-Installable-0f1117?style=for-the-badge&logo=pwa&logoColor=%230ea5e9" alt="PWA" />
    <img src="https://img.shields.io/badge/Vite-Build_Tool-0f1117?style=for-the-badge&logo=vite&logoColor=%238b5cf6" alt="Vite" />
    <img src="https://img.shields.io/badge/License-MIT-0f1117?style=for-the-badge&logoColor=%2310b981" alt="MIT License" />
  </p>
</div>

<br />

> **🚀 Official Documentation:** [docs.uraj.dev/doit-mern](https://docs.uraj.dev/doit-mern) — Read deep dives into the MERN migration, JWT auth, stateless API design, and component architecture.

---

## ✦ Table of Contents

1. [What is do.it?](#what-is-doit)
2. [System Architecture](#system-architecture)
3. [Route Map](#route-map)
4. [User Flow](#user-flow)
5. [Core Features](#core-features)
6. [Analytics Dashboard](#analytics-dashboard)
7. [Database Schema](#database-schema)
8. [API Reference](#api-reference)
9. [Project Structure](#project-structure)
10. [Component & Page Breakdown](#component--page-breakdown)
11. [Environment Setup](#environment-setup)
12. [Installation & Running Locally](#installation--running-locally)
13. [How Things Work Under the Hood](#how-things-work-under-the-hood)

---

## What is do.it?

**do.it** is a comprehensive habit-building application that combines visual progress tracking, keyboard-first productivity, and deep analytics into one fluid experience. Originally a Firebase SPA, it has been fully migrated to a MERN stack with proper client-side routing, offline support, and PWA installation.

The app is designed to stay out of your way: jump in as an anonymous guest, use the keyboard to complete habits in seconds, then check the analytics to see real patterns in your behaviour over time.

**Key pillars:**
- **Keyboard-first** — command palette, number keys, single-letter shortcuts
- **Offline-first** — mutations queue in `localStorage` and sync on reconnect
- **Analytics-first** — seven distinct chart/table views built from your actual data
- **Route-first** — real URLs, bookmarkable views, browser back/forward works

---

## System Architecture

```mermaid
graph TB
    subgraph BROWSER["Browser"]
        direction TB
        ROUTER["React Router v7\nBrowserRouter"]
        ROUTER --> LANDING["/  LandingRoute"]
        ROUTER --> LAYOUT["AppLayout\n(protected shell)"]
        LAYOUT --> HABITS["/habits  HabitsPage"]
        LAYOUT --> STATS["/stats  StatsPage"]

        subgraph CONTEXTS["Global Contexts"]
            AUTH["AuthContext\nJWT lifecycle"]
            HABIT["HabitContext\nCRUD + optimistic"]
            OFFLINE["OfflineContext\nqueue + sync"]
            THEME["ThemeContext\ndark / light"]
        end

        subgraph FEATURES["Feature Modules"]
            CMD["CommandPalette\nCtrl+K"]
            DND["DnD Kit\ndrag reorder"]
            VIEWS["3 Views\nList · Grid · Calendar"]
            ANALYTICS["7 Analytics\ncharts + table"]
            TIMER["FocusTimer\nPomodoro"]
            IE["Import / Export\nJSON · CSV"]
        end
    end

    subgraph SERVER["Express.js  (Node)"]
        AMIDDLEWARE["auth.js middleware\nJWT verify"]
        AROUTES["/api/auth\nregister · login · google\nanonymous · refresh · logout"]
        HROUTES["/api/habits\nCRUD"]
    end

    subgraph DB["MongoDB  (Mongoose)"]
        USCHEMA["User\nemail · password · googleId\ndisplayName · isAnonymous\nrefreshToken"]
        HSCHEMA["Habit\ntitle · category · duration\nhistory · streak · userId"]
    end

    BROWSER -- "Axios + Bearer token\nwithCredentials (cookie)" --> SERVER
    SERVER --> DB
```

---

## Route Map

```mermaid
flowchart LR
    ROOT["/"] -->|authenticated| HABITS["/habits"]
    ROOT -->|guest| LANDING["Landing Page"]

    HABITS -->|"?view=list"| LIST["List View\nDnD sortable"]
    HABITS -->|"?view=grid"| GRID["Grid View\ncompact cards"]
    HABITS -->|"?view=calendar"| CAL["Calendar View\nmonth + day detail"]

    STATS_R["/stats"] --> STATS_P["Stats Page\n7 analytics sections"]

    DASH["/dashboard"] -->|redirect| HABITS

    NOTFOUND["/*"] --> 404["404 Page"]

    style ROOT fill:#0ea5e9,color:#fff,stroke:none
    style HABITS fill:#8b5cf6,color:#fff,stroke:none
    style STATS_R fill:#10b981,color:#fff,stroke:none
    style NOTFOUND fill:#f43f5e,color:#fff,stroke:none
```

| Path | Component | Auth | Notes |
|---|---|---|---|
| `/` | `LandingRoute` | Public | Redirects to `/habits` if logged in |
| `/habits` | `HabitsPage` | ✅ Protected | `?view=list\|grid\|calendar` |
| `/stats` | `StatsPage` | ✅ Protected | Full analytics dashboard |
| `/dashboard` | — | ✅ Protected | Permanent redirect → `/habits` |
| `*` | `NotFoundPage` | Public | 404 with home button |

---

## User Flow

```mermaid
flowchart TB
    START(["User visits do.it"]) --> CHECK{Authenticated?}
    CHECK -->|Yes| HABITS_PAGE["/habits"]
    CHECK -->|No| LANDING_PAGE["Landing Page"]

    LANDING_PAGE -->|"Continue as Guest"| ANON["POST /api/auth/anonymous\nCreate guest user + issue tokens"]
    LANDING_PAGE -->|"Sign In / Register"| AUTH["POST /api/auth/login\nor /register or /google"]

    ANON --> HABITS_PAGE
    AUTH --> HABITS_PAGE

    HABITS_PAGE --> VIEW{Choose View}
    VIEW -->|"L / list icon"| LIST_V["List View\nDrag to reorder\n1–9 to complete"]
    VIEW -->|"G / grid icon"| GRID_V["Grid View\nCategory colour cards"]
    VIEW -->|"C / calendar icon"| CAL_V["Calendar View\nMonth grid + day panel"]

    HABITS_PAGE -->|"Ctrl+K"| PALETTE["Command Palette\nSearch any action"]
    HABITS_PAGE -->|"Play button"| TIMER_V["Focus Timer\nPomodoro / free mode"]
    HABITS_PAGE -->|"Stats tab"| STATS_PAGE["/stats  Analytics"]

    STATS_PAGE --> ANALYTICS["7 sections:\nOverview · Trends · Weekday · Monthly\nCalendar · Category · Performance · Streaks"]

    HABITS_PAGE -->|"Download icon"| EXPORT["Export JSON / CSV\nor Import file"]

    style HABITS_PAGE fill:#8b5cf6,color:#fff,stroke:none
    style STATS_PAGE fill:#10b981,color:#fff,stroke:none
    style PALETTE fill:#0ea5e9,color:#fff,stroke:none
```

---

## Core Features

### 🗺️ Client-Side Routing (React Router v7)
Real URL routes — `/habits`, `/stats`. Browser back/forward, direct deep links, and bookmarks all work. The habit sub-view is persisted as a URL search param (`?view=grid`) so it survives refresh. A `ProtectedRoute` guard handles unauthenticated access with a loading spinner to prevent flashes.

### ⌨️ Command Palette (`Ctrl+K`)
A full fuzzy-search command palette opens with `Ctrl+K` from anywhere in the app. Commands are grouped — Navigate, Actions, Data, Habits. Every habit gets a "Complete" and "Start timer" command. Keyboard navigation with `↑↓`, `Enter` to run, `Esc` to close.

**Global keyboard shortcuts:**

| Key | Action |
|---|---|
| `Ctrl + K` | Open command palette |
| `1` – `9` | Complete habit by position (list view) |
| `N` | New habit modal |
| `T` | Toggle light / dark theme |
| `L` | Switch to List view |
| `G` | Switch to Grid view |
| `C` | Switch to Calendar view |

### 📋 Three Habit Views
- **List** — default sortable list with drag-and-drop reordering, keyboard completion by number
- **Grid** — compact 3-column card grid with category colour accents, hover actions
- **Calendar** — month grid with colour-coded completion dots; click any day for a detail panel showing every habit's status

### 🖱️ Drag-and-Drop Reordering
Built with `@dnd-kit`. Drag handle appears on row hover. Order is persisted to `localStorage` and re-applied on every fetch. A ghost overlay mirrors the dragged card during the gesture.

### 🔐 Anonymous-First Authentication
Users can jump in as a guest instantly — no sign-up required. The backend creates a temporary MongoDB User document and issues a full access + refresh token pair. When ready, the user can "Link Account" to convert the guest account to a permanent email or Google account without losing any habit data.

### 🔑 Access + Refresh Token Pair
Short-lived 15-minute access tokens stored in `localStorage`. Long-lived 7-day refresh tokens stored in `httpOnly` cookies (never accessible to JavaScript). The Axios response interceptor silently refreshes the access token on any 401 and replays the original request — the user never sees an expiry.

### 📴 Offline-First with Sync
`OfflineContext` tracks `navigator.onLine`. When offline, all habit mutations (add, update, delete) are stored as a queue in `localStorage`. When connectivity returns the queue is flushed automatically and state re-syncs with the server. An animated banner informs the user of their connection status and pending changes.

### 📲 PWA — Install on Desktop & Mobile
`vite-plugin-pwa` generates a service worker and web app manifest. Static assets are precached on install. API calls use a NetworkFirst strategy with a 5-second timeout fallback to the cache. The app can be installed from the browser address bar on Chrome, Edge, Safari (iOS), and Safari (macOS).

### 📤 Import / Export (JSON & CSV)
Export your complete habit history as a JSON or CSV file from the nav dropdown or command palette. Import data back via a drag-and-drop modal that shows a preview before confirming. Useful for backups and migrating between accounts.

---

## Analytics Dashboard

The Stats page (`/stats`) contains seven sections, all computed from your actual habit history with no extra API calls.

```mermaid
graph LR
    STATS["/stats  StatsPage"] --> S1["Overview\n6 KPI cards"]
    STATS --> S2["Trends & Patterns\n30-day area + weekday bar"]
    STATS --> S3["Calendar View\n6-month bar + yearly heatmap"]
    STATS --> S4["Category Breakdown\nWeekly stacked bar + donut"]
    STATS --> S5["Per-Habit Performance\nCompletion rate table"]
    STATS --> S6["Streak Timeline\n60-day sparklines"]
    STATS --> S7["Streak Leaderboard\nTop 6 by current streak"]

    style STATS fill:#10b981,color:#fff,stroke:none
```

| Section | Charts / Components | What it shows |
|---|---|---|
| **Overview** | 6 stat cards | Today's rate, this-week rate, perfect days this month, best streak, all-time streak, total check-ins |
| **Trends & Patterns** | Area chart + bar chart | 30-day completion trend with avg line; 90-day weekday consistency patterns |
| **Calendar View** | Bar chart + heatmap | 6-month monthly rates; full-year GitHub-style heatmap with month labels and legend |
| **Category Breakdown** | Stacked bar + donut | Weekly habits completed by category; proportion of habits per category |
| **Per-Habit Performance** | Table with inline bars | Last-30d rate, all-time rate, streak, total completions per habit |
| **Streak Timeline** | Line sparklines | 60-day streak history for top 5 habits using their category colour |
| **Leaderboard** | Ranked cards | Top 6 habits sorted by current streak with gold/silver/bronze styling |

A **date-range filter** (7d / 30d / 90d / 6mo / All) in the Trends section controls the lookback window for both the completion trend and weekday chart.

---

## Database Schema

```mermaid
erDiagram
    USER ||--o{ HABIT : "owns"

    USER {
        ObjectId _id PK
        string email "sparse index — null for guests"
        string password "bcrypt hash"
        string displayName
        boolean isAnonymous
        string refreshToken "httpOnly cookie mirror"
        Date createdAt
        Date updatedAt
    }

    HABIT {
        ObjectId _id PK
        ObjectId userId FK
        string title
        string category "Health · Productivity · Learning · Mindfulness · Finance · custom"
        number duration "minutes"
        string frequency "daily (default)"
        Object history "{ 'YYYY-MM-DD': true } — O(1) lookup"
        number streak "current streak — updated on toggle"
        Date createdAt
        Date updatedAt
    }
```

**Design decisions:**
- **Sparse index on `email`** — allows unlimited anonymous users with `null` email without triggering MongoDB unique-key conflicts.
- **`history` as an Object/Map** — storing `{ 'YYYY-MM-DD': true }` gives O(1) lookup for "was this habit done on date X?" vs O(n) for an array scan.
- **`streak` as a denormalised field** — updated on every toggle so the leaderboard and stat cards never need to recompute it from raw history on read.
- **`refreshToken` on User** — enables token rotation (each refresh issues a new refresh token) and server-side revocation on logout.

---

## API Reference

All routes are prefixed with `/api`.

### Auth — `/api/auth`

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/anonymous` | — | Create guest session, issue tokens |
| `POST` | `/register` | — | Email + password registration |
| `POST` | `/login` | — | Email + password login |
| `POST` | `/google` | — | Google OAuth credential exchange |
| `POST` | `/link` | ✅ | Upgrade anonymous → permanent account |
| `POST` | `/refresh` | cookie | Silent access-token rotation |
| `POST` | `/logout` | cookie | Invalidate refresh token + clear cookie |
| `GET` | `/me` | ✅ | Return current user object |
| `PUT` | `/profile` | ✅ | Update display name |

### Habits — `/api/habits`

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/` | ✅ | Fetch all habits for current user |
| `POST` | `/` | ✅ | Create a new habit |
| `PUT` | `/:id` | ✅ | Update habit fields (title, history, streak, …) |
| `DELETE` | `/:id` | ✅ | Delete a habit |

---

## Project Structure

```text
doit-mern/
├── backend/                        # Express.js API server
│   ├── middleware/
│   │   └── auth.js                 # JWT access-token verification middleware
│   ├── models/
│   │   ├── User.js                 # Mongoose User schema
│   │   └── Habit.js                # Mongoose Habit schema
│   ├── routes/
│   │   ├── auth.js                 # Auth routes (register, login, google, refresh…)
│   │   └── habits.js               # Habit CRUD routes
│   ├── server.js                   # Express entry — CORS, cookie-parser, MongoDB
│   └── package.json
│
├── frontend/                       # React 19 + Vite app
│   ├── public/
│   │   ├── logo.png
│   │   └── logo.jpg
│   ├── src/
│   │   ├── pages/                  # Route-level page components
│   │   │   ├── LandingRoute.jsx    # / — public landing + auth redirect
│   │   │   ├── HabitsPage.jsx      # /habits — dashboard (DnD, 3 views, timer)
│   │   │   ├── StatsPage.jsx       # /stats — analytics shell
│   │   │   └── NotFoundPage.jsx    # * — 404
│   │   │
│   │   ├── components/
│   │   │   ├── AppLayout.jsx       # Shared nav + portals + <Outlet />
│   │   │   ├── ProtectedRoute.jsx  # Auth guard with spinner
│   │   │   ├── LandingPage.jsx     # Marketing hero page
│   │   │   ├── StatsView.jsx       # Analytics dashboard orchestrator
│   │   │   ├── CalendarView.jsx    # Month grid + day detail panel
│   │   │   ├── GridView.jsx        # Compact 3-col habit cards
│   │   │   ├── Heatmap.jsx         # Yearly GitHub-style heatmap
│   │   │   ├── CommandPalette.jsx  # Ctrl+K command palette
│   │   │   ├── FocusTimer.jsx      # Pomodoro / free-mode timer
│   │   │   ├── AddHabitModal.jsx   # macOS-style habit creation window
│   │   │   ├── AuthModal.jsx       # Login / register / Google OAuth
│   │   │   ├── EditProfileModal.jsx
│   │   │   ├── ConfirmationModal.jsx
│   │   │   ├── ImportModal.jsx     # Drag-drop import with preview
│   │   │   ├── OfflineBanner.jsx   # Offline / syncing status banner
│   │   │   ├── BackgroundGlow.jsx  # Animated mesh-gradient backdrop
│   │   │   └── analytics/          # Analytics sub-components
│   │   │       ├── StatCards.jsx
│   │   │       ├── CompletionTrend.jsx
│   │   │       ├── DayOfWeekChart.jsx
│   │   │       ├── MonthlyOverview.jsx
│   │   │       ├── HabitPerformanceTable.jsx
│   │   │       ├── StreakTimeline.jsx
│   │   │       └── DateRangeFilter.jsx
│   │   │
│   │   ├── contexts/
│   │   │   ├── AuthContext.jsx     # JWT lifecycle, login/logout/refresh
│   │   │   ├── HabitContext.jsx    # Habits CRUD + optimistic updates + order
│   │   │   ├── OfflineContext.jsx  # Online state + mutation queue + flush
│   │   │   └── ThemeContext.jsx    # dark/light + localStorage persist
│   │   │
│   │   ├── utils/
│   │   │   ├── helpers.js          # getTodayStr, calculateStreak, formatDuration
│   │   │   └── importExport.js     # exportJSON, exportCSV, parseImportFile
│   │   │
│   │   ├── constants/index.js      # DEFAULT_CATEGORIES, CATEGORY_COLORS
│   │   ├── lib/utils.js            # cn() — clsx + tailwind-merge
│   │   ├── api.js                  # Axios instance + request/response interceptors
│   │   ├── App.jsx                 # Route definitions
│   │   └── main.jsx                # BrowserRouter + provider tree
│   │
│   ├── vercel.json                 # SPA rewrite rule for Vercel
│   ├── vite.config.js              # Vite + React + PWA plugin
│   ├── tailwind.config.js
│   └── package.json
│
├── LICENSE
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
└── README.md
```

---

## Component & Page Breakdown

### Pages (`src/pages/`)

**`LandingRoute.jsx`**  
Public entry point. Redirects authenticated users straight to `/habits`. Renders `LandingPage` with guest login and auth modal wiring for everyone else.

**`HabitsPage.jsx`**  
The main productivity view. Manages all habit interactions: toggling, timer launch, drag-and-drop reorder, three sub-views (list/grid/calendar) persisted as a URL param, the add-habit modal, deletion confirmation, and all page-level keyboard shortcuts.

**`StatsPage.jsx`**  
Thin shell that pulls habits from context and renders `StatsView` with page-level animation.

**`NotFoundPage.jsx`**  
Minimal 404 with a full-screen background glow and a "Go Home" button.

### Shared Shell (`src/components/AppLayout.jsx`)
Renders once for all protected routes via React Router's `<Outlet />`. Contains: the sticky nav bar, the Ctrl+K command palette, the export/import dropdown menu, the user menu, `OfflineBanner`, and all global modals (`EditProfile`, `ImportModal`, `AuthModal`). Avoids duplicating nav across pages.

### Authentication (`AuthContext`, `ProtectedRoute`)
`AuthContext` manages the full token lifecycle — loading the user from `/api/auth/me` on mount, exposing `login`, `register`, `loginWithGoogle`, `signInAnonymously`, `linkAccount`, `logout`. The Axios response interceptor silently retries 401s after refreshing the access token; a pending queue prevents duplicate refresh calls.

`ProtectedRoute` wraps the layout and shows a spinner while auth state loads, then redirects unauthenticated users to `/`.

### Habit State (`HabitContext`, `OfflineContext`)
`HabitContext` provides optimistic CRUD: state is updated immediately, the API call fires in the background, and state is reverted on failure. When `isOnline` is false, mutations are instead written to a `localStorage` queue by `OfflineContext`. When the browser goes back online the queue is flushed and habits are re-fetched.

Drag-and-drop order is stored separately in `localStorage` via `reorderHabits` and re-applied after every fetch with `applyOrder`.

### Analytics (`StatsView`, `analytics/`)
`StatsView` orchestrates seven sections. All computation is done in `useMemo` hooks — no extra API calls. The `DateRangeFilter` pill drives the lookback window for `CompletionTrend` and `DayOfWeekChart`.

---

## Environment Setup

### Backend — `backend/.env`

```env
PORT=5001
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/doit
ACCESS_TOKEN_SECRET=generate_a_random_64_char_string
REFRESH_TOKEN_SECRET=generate_a_different_random_64_char_string
GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

### Frontend — `frontend/.env`

```env
VITE_API_URL=http://localhost:5001/api
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com
```

> For production, set `FRONTEND_URL` to your deployed frontend URL (e.g. `https://doit.vercel.app`) and `NODE_ENV=production` on the backend. The refresh cookie automatically switches to `Secure; SameSite=None` for cross-origin deployment.

---

## Installation & Running Locally

**Prerequisites:** Node.js ≥ 18, a MongoDB Atlas cluster (or local MongoDB).

```bash
# 1. Clone
git clone https://github.com/yuvrajshrirame/doit-mern.git
cd doit-mern

# 2. Backend
cd backend
npm install
# create backend/.env from the template above
node server.js

# 3. Frontend (new terminal)
cd frontend
npm install
# create frontend/.env from the template above
npm run dev
```

Open **http://localhost:5173** — the frontend dev server proxies nothing; Axios points directly at `VITE_API_URL`.

**Build for production:**
```bash
cd frontend && npm run build   # outputs to frontend/dist/
                               # generates sw.js + workbox for PWA
```

---

## How Things Work Under the Hood

### Access + Refresh Token Architecture
On every login the backend issues two tokens: a 15-minute access token returned in the JSON body (stored in `localStorage`) and a 7-day refresh token set as an `httpOnly` cookie (never readable by JavaScript). When the access token expires, the Axios response interceptor catches the 401, fires a silent `POST /api/auth/refresh` using the cookie, stores the new access token, and replays every queued request — the user never sees an error or a redirect.

Each refresh call rotates the refresh token, making stolen tokens one-time-use. Logout clears both the cookie and the stored `refreshToken` on the User document, invalidating all sessions server-side.

### Offline Mutation Queue
`OfflineContext` listens to `window` `online` / `offline` events. When offline, `HabitContext` writes each mutation (`{ type, id, data }`) to a `localStorage` array instead of calling the API. When the `online` event fires, `flushQueue` iterates the array in order, replays each API call, then clears the queue and re-fetches habits. This means completing habits, adding habits, or deleting habits all work without connectivity and sync seamlessly on reconnect.

### Drag-and-Drop Persistence
`@dnd-kit/core` handles the pointer and keyboard sensor logic. On `dragEnd`, `arrayMove` reorders the in-memory array and `reorderHabits` saves the new ID order to `localStorage`. Every subsequent `fetchHabits` call runs the returned server array through `applyOrder`, which re-sorts by the saved IDs and appends any new habits at the end. The order is local-only — the server always returns habits by `createdAt` descending.

### Streak Calculation
Streak calculation is entirely client-side. `calculateStreak` scans backwards from today through `history`, incrementing a counter for each consecutive day that has a truthy entry and stopping at the first gap. It runs on every habit toggle — no server round-trip needed. The `streak` field is persisted back to MongoDB on each update so leaderboard and stat cards can display it without recomputation on read.

### Client-Side Routing & SPA Rewrite
React Router v7 uses the HTML5 History API (`BrowserRouter`). In production on Vercel, `frontend/vercel.json` contains a catch-all rewrite rule that returns `index.html` for every non-asset path, so navigating directly to `/habits` or `/stats` works without a 404. In Vite dev the dev server already handles this natively.

### Category Colour System
`CATEGORY_COLORS` in `constants/index.js` maps each category name to a hex value. This single source of truth is consumed by the weekly stacked bar chart, the focus-areas donut chart, the per-habit performance table, the grid view card accents, and the streak sparklines — so colours are always consistent across every surface.

<br />

<div align="center">
  <sub>Built with 💧 by Yuvraj</sub>
</div>
