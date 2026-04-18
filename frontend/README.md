# Turret Command Center — Frontend

React + TypeScript SPA for the Turret Command Center enterprise VoIP management system.

> For the full system documentation (backend + frontend), see the [root README](../README.md).

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Pages & Routes](#pages--routes)
- [Authentication & Authorization](#authentication--authorization)
- [API Layer](#api-layer)
- [Real-Time WebSocket](#real-time-websocket)
- [Custom Hooks](#custom-hooks)
- [Components](#components)
- [Data Visualization](#data-visualization)
- [Configuration](#configuration)
- [Scripts](#scripts)

---

## Tech Stack

| Category | Technology |
|----------|-----------|
| **Framework** | React 18.3 + TypeScript |
| **Build Tool** | Vite 7.3 (SWC compiler) |
| **UI Library** | shadcn/ui (60+ components) |
| **Styling** | Tailwind CSS 3.4 + CSS Variables |
| **State Management** | TanStack React Query 5 |
| **Routing** | React Router DOM 6 (lazy-loaded, protected) |
| **Real-Time** | @stomp/stompjs over native WebSocket (`brokerURL`) |
| **Charts** | Recharts 2.15 |
| **Maps** | Leaflet + PMTiles + Protomaps |
| **Export** | xlsx (Excel/CSV export) |
| **Theming** | next-themes (Dark/Light mode) |
| **Icons** | Lucide React |
| **Fonts** | Orbitron (display headings) + Rajdhani (body) |

---

## Project Structure

```
frontend/src/
├── components/
│   ├── ui/                      # shadcn/ui components (60+)
│   ├── analytics/               # Turret CRUD modals + TurretTable (live state column)
│   ├── users/                   # User CRUD components
│   ├── roles/                   # Role CRUD + permission assignment UI
│   ├── permissions/             # Permission CRUD
│   ├── devices/                 # IP phone device management
│   ├── hostConfig/              # Host IP configuration
│   ├── skeletons/               # Loading placeholder components
│   │   ├── DashboardSkeleton.tsx
│   │   ├── AnalyticsSkeleton.tsx
│   │   └── ReportSkeleton.tsx
│   ├── AppLayout.tsx            # Main layout wrapper
│   ├── AppSidebar.tsx           # Collapsible sidebar (permission-filtered nav)
│   ├── AppHeader.tsx            # Top bar with theme toggle
│   ├── TurretDashboard.tsx      # Real-time STOMP monitoring dashboard
│   ├── TurretLocationMap.tsx    # Leaflet + PMTiles geospatial map
│   ├── CRM.tsx                  # CRM deals dashboard
│   ├── CallStatsChart.tsx       # Call statistics charts (Recharts)
│   ├── PageStatsHeader.tsx      # Stats header with mini pie/bar charts
│   ├── TablePagination.tsx      # Reusable pagination component
│   ├── ErrorBoundary.tsx        # React error boundary
│   └── ThemeToggle.tsx          # Dark/Light mode toggle
├── pages/
│   ├── Login.tsx                # JWT authentication page
│   ├── Index.tsx                # Dashboard → TurretDashboard
│   ├── Analytics.tsx            # Turret management + live WebSocket call state
│   ├── TurretLocation.tsx       # Interactive map with turret markers
│   ├── DeviceManagement.tsx     # IP phone CRUD
│   ├── HostConfigManagement.tsx # Network host configuration CRUD
│   ├── UserManagement.tsx       # Users / Roles / Permissions (tabbed)
│   ├── Profile.tsx              # User profile + assigned turret details
│   ├── NotFound.tsx             # 404 page
│   └── reports/
│       ├── AuditReport.tsx               # Call audit (server paginated, filtered)
│       ├── LoginLogoutAuditReport.tsx    # Session audit (server paginated)
│       ├── IPPhoneAuditReport.tsx        # IP phone activity log
│       ├── IPPhoneDisconnectReport.tsx   # Phone disconnect events
│       └── TurretDisconnectReport.tsx    # Turret disconnect events
├── hooks/
│   ├── useTurrets.ts            # Turret CRUD (React Query + mutations)
│   ├── useUsers.ts              # User management
│   ├── useRoles.ts              # Role management
│   ├── usePermissions.ts        # Permission management
│   ├── useRolePermissions.ts    # Role-permission mapping
│   ├── useDevices.ts            # IP phone CRUD
│   ├── useHostConfigs.ts        # Host config CRUD
│   ├── useTopDealers.ts         # Dashboard summary
│   ├── useChannels.ts           # Turret channels
│   ├── useLocations.ts          # Location data
│   ├── useDebounce.ts           # 300ms debounced search
│   ├── usePagination.ts         # Client-side pagination state
│   └── use-toast.ts             # Toast notification
├── lib/
│   ├── api.ts                   # API_BASE_URL, WS_BROKER_URL, ENDPOINTS, apiFetch<T>
│   ├── auth.ts                  # JWT storage, refresh, permission checks
│   ├── utils.ts                 # Tailwind cn() utility
│   └── excelExport.ts           # CSV/Excel helpers (xlsx)
├── types/
│   └── userManagement.ts        # TypeScript interfaces
├── App.tsx                      # Root component with routing
├── main.tsx                     # Entry point
└── index.css                    # Global styles + Tailwind
```

---

## Getting Started

### Prerequisites

- **Node.js** >= 18.x
- **Backend** running on `http://localhost:8083` (see [root README](../README.md))

### Install & run

```bash
npm install
npm run dev
```

Open **http://localhost:8080/myapp/**

```
Username : admin
Password : admin123
```

---

## Pages & Routes

All routes under `/myapp/`. Lazy-loaded with `React.lazy()`, protected by `AuthGuard` + `ProtectedRoute`.

| Route | Page | Permission |
|-------|------|-----------|
| `/` | Login | — |
| `/dashboard` | Real-time turret monitoring | `/dashboard` |
| `/turret-location` | Geospatial map | `/turret-location` |
| `/analytics` | Turret management + live state | `/analytics` |
| `/devices` | IP phone CRUD | `/devices` |
| `/host-config` | Host IP configuration | `/host-config` |
| `/user-management` | Users / Roles / Permissions | `/user-management` |
| `/profile` | User profile + assigned turret | `/profile` |
| `/alerts` | CRM deals dashboard | `/alerts` |
| `/settings` | Settings (placeholder) | `/settings` |
| `/reports/call-audit` | Call audit report | `/reports/call-audit` |
| `/reports/login-logout-audit` | Session audit | `/reports/login-logout-audit` |
| `/reports/ip-phone-audit` | IP phone audit | `/reports/ip-phone-audit` |
| `/reports/ip-phone-disconnect` | Phone disconnects | `/reports/ip-phone-disconnect` |
| `/reports/turret-disconnect` | Turret disconnects | `/reports/turret-disconnect` |

The sidebar automatically hides items the current user lacks permission for.

---

## Authentication & Authorization

### Flow

```
1. POST /auth/login → { access_token, refresh_token, user }
2. Store in localStorage: auth_token, refresh_token, auth_user
3. Before each request: ensureValidToken()
   ├── If token expires within 60s → POST /auth/refresh
   └── Attach Bearer token to Authorization header
4. On 401 → refresh once → retry → if fails: logout → redirect to /
5. ProtectedRoute checks hasPermission(path) for each route
6. Sidebar shows only permitted pages
```

### Key functions (`lib/auth.ts`)

| Function | Purpose |
|----------|---------|
| `login(username, password)` | Authenticate, store tokens, return user |
| `logout()` | Clear localStorage, redirect |
| `refreshAccessToken()` | Exchange refresh token for new access token |
| `ensureValidToken()` | Proactive refresh if token expires in 60s |
| `isAuthenticated()` | Check if valid token exists |
| `hasPermission(path)` | Check if user has page permission |
| `getUserPermissions()` | Get array of all user permission strings |
| `getUser()` | Get stored user object |

---

## API Layer

### Configuration (`lib/api.ts`)

```typescript
export const API_BASE_URL = "http://localhost:8083";
export const WS_BROKER_URL = "ws://localhost:8083/ws/websocket";
```

### `apiFetch<T>(endpoint, options?)`

Generic typed fetch wrapper:
- Calls `ensureValidToken()` before every request
- Injects `Authorization: Bearer <token>` header
- On `401` → refreshes token → retries once
- On refresh failure → calls `logout()` → redirects to login
- Returns parsed JSON typed as `T`

### Endpoints Map

```typescript
ENDPOINTS = {
  CALL_AUDIT:              "/audit/filter",
  IP_PHONE_AUDIT:          "/ipPhoneAdit/getAllData",
  IP_PHONE_DISCONNECT:     "/ipPhoneDisconnect/getAllData",
  TURRET_DISCONNECT:       "/turretDisconnect/getAllData",
  TURRETS:                 "/turrets",
  TURRETS_ACTIVE:          "/turrets/active",
  TURRETS_BY_COORDINATES:  "/turrets/active/by-coordinates",
  DEVICES:                 "/ipPhones",
  LOCATIONS:               "/location",
  ROLES:                   "/roles",
  ROLE_PERMISSIONS:        "/role-permissions",
  UPLOAD_CSV:              "/turrets/upload",
  LOGIN_LOGOUT_SESSIONS:   "/turret-login-logout/sessions",
  TOP_DEALERS:             "/dashboard/summary",
  HOST_IP_CONFIGS:         "/host-ip-configs",
  HOST_IP_CONFIGS_GET_ALL: "/host-ip-configs/getAll",
  HOST_IP_CONFIGS_BY_IP:   "/host-ip-configs/ip",
}
```

---

## Real-Time WebSocket

The app uses `@stomp/stompjs` with `brokerURL` (native WebSocket — not SockJS).

### Dashboard (`TurretDashboard.tsx`)

```typescript
const client = new StompClient({
  brokerURL: WS_BROKER_URL,   // ws://localhost:8083/ws/websocket
  reconnectDelay: 5000,
});
```

| Subscription | Handler |
|-------------|---------|
| `/topic/turret-events` | Update per-line state map; play ringing audio for INCOMING; sort cards by activity |
| `/topic/disconnect-warning` | Show warning modal; play hooter audio |
| `/queue/turret-connections` | Add/remove turret cards; show disconnect details dialog; play hooter |

**Audio:**
- `notification.mp3` — loops while any line is ringing
- `hooter.mp3` — plays on turret disconnect / warning
- Mute toggle button in the header controls

**View modes:** Cards grid (default) or Table view toggle.

**Card sort priority:** Ringing → Conversation → CommonHold → Idle

### Turret Management (`Analytics.tsx`)

Separate STOMP client subscribing to `/topic/turret-events`:

```
lineDataMap (Map<lineKey, { state, partyNo, lineNo }>)
    ↓ per turret: compute dominant state
turretCallStateMap (Map<turretName, "Ringing"|"Conversation"|"CommonHold"|"Idle">)
    ↓ passed as prop
TurretTable → "Live State" column with animated badges
```

Row highlights:
- Amber background — turret is Ringing
- Green background — turret is in Conversation

Header shows Live / Offline WebSocket status indicator.

---

## Custom Hooks

All data hooks use React Query with `staleTime: 30_000`, `refetchOnWindowFocus: false`.

| Hook | Returns | Mutations |
|------|---------|-----------|
| `useTurrets()` | `{ turrets, isLoading, refetch }` | `addTurret`, `updateTurret`, `deleteTurret` |
| `useUsers(search?)` | `{ users, isLoading }` | `createUser`, `updateUser`, `deleteUser` |
| `useRoles(search?)` | `{ roles, isLoading }` | `createRole`, `updateRole`, `deleteRole` |
| `usePermissions(search?)` | `{ permissions, isLoading }` | `createPermission`, `updatePermission`, `deletePermission` |
| `useRolePermissions(roleId)` | `{ permissions, isLoading }` | `assignPermission`, `removePermission`, `setPermissions` |
| `useDevices()` | `{ devices, isLoading }` | `createDevice`, `updateDevice`, `deleteDevice` |
| `useHostConfigs()` | `{ configs, isLoading }` | `createConfig`, `updateConfig`, `deleteConfig` |
| `useTopDealers()` | `{ data, isLoading }` | — |
| `useDebounce(value, delay)` | Debounced value | — |
| `usePagination({ data })` | `{ paginatedData, currentPage, pageSize, totalItems, ... }` | — |

---

## Components

### shadcn/ui (60+ components)

`Accordion` `Alert` `AlertDialog` `Avatar` `Badge` `Button` `Calendar` `Card`
`Carousel` `Checkbox` `Collapsible` `Command` `ContextMenu` `Dialog` `Drawer`
`DropdownMenu` `Form` `HoverCard` `Input` `InputOTP` `Label` `Menubar`
`NavigationMenu` `Pagination` `Popover` `Progress` `RadioGroup` `Resizable`
`ScrollArea` `Select` `Separator` `Sheet` `Sidebar` `Skeleton` `Slider`
`Switch` `Table` `Tabs` `Textarea` `Toast` `Toaster` `Toggle` `ToggleGroup`
`Tooltip` `Chart`

### Loading Skeletons

Each major page has a dedicated skeleton shown during initial data load:
- `DashboardSkeleton` — dashboard page
- `AnalyticsSkeleton` — turret management page
- `ReportSkeleton` — all report pages (configurable column count)

### Key Custom Components

| Component | Description |
|-----------|-------------|
| `TurretDashboard` | Full STOMP dashboard with card/table views, audio, disconnect dialogs |
| `TurretTable` | Sortable turret table with Live State column (WebSocket-driven badges) |
| `TurretLocationMap` | Leaflet map with PMTiles tiles and turret markers |
| `PageStatsHeader` | Compact header with stats grid + two mini Recharts pie/bar charts |
| `CallStatsChart` | Call state distribution chart (Conversation/Ringing/Hold/Idle) |
| `TablePagination` | Reusable pagination controls with page size selector |
| `AppSidebar` | Collapsible sidebar with permission-filtered navigation items |

---

## Data Visualization

Built with **Recharts** via shadcn `Chart` component:

| Chart | Used In | Data |
|-------|---------|------|
| Pie/Donut | `PageStatsHeader` | Status distribution, turret counts |
| Bar | `CallStatsChart` | Call state counts |
| Bar | Report `PageStatsHeader` | Audit data breakdowns |
| Area/Line | Activity timelines | Session/call trends |

---

## Configuration

### Vite (`vite.config.ts`)

```typescript
{
  base: '/myapp/',
  server: {
    port: 8080,
    host: '::',
    headers: {
      'Access-Control-Allow-Origin': '*',  // PMTiles support
    }
  },
  resolve: {
    alias: { '@': './src' }
  }
}
```

### Tailwind (`tailwind.config.ts`)

- **Dark mode**: Class-based (`class`)
- **Custom fonts**: Orbitron (display), Rajdhani (body)
- **Custom animations**: `pulse-glow`, `radar-sweep`, `accordion-down`, `accordion-up`, `shake`
- **CSS variables**: Full theming (background, foreground, primary, success, warning, destructive, sidebar, chart colors)
- **Plugin**: `tailwindcss-animate`

### TypeScript (`tsconfig.json`)

- Path alias: `@/*` → `./src/*`
- `noImplicitAny: false` (relaxed)
- `skipLibCheck: true`

---

## Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `dev` | `npm run dev` | Start dev server at localhost:8080/myapp/ |
| `build` | `npm run build` | TypeScript check + Vite production build |
| `preview` | `npm run preview` | Preview production build locally |
| `lint` | `npm run lint` | Run ESLint |

---

## Type Definitions

### Turret (from `hooks/useTurrets.ts`)

```typescript
interface Turret {
  id: string;
  turretId: string;
  name: string;
  turretName: string;
  ip: string;
  port: number | string;
  notificationIP: string;
  subscribePort: number | string;
  profileName: string;
  noOfChannel: number | string;
  longitude?: string;
  latitude?: string;
  officeLocation?: string | null;
  channels: TurretChannel[];
  isActive?: boolean;
  isDeleted?: boolean;
}
```

### Available Permissions

```
/dashboard                     /turret-location
/analytics                     /devices
/host-config                   /user-management
/profile                       /alerts
/settings                      /reports/call-audit
/reports/login-logout-audit    /reports/ip-phone-audit
/reports/ip-phone-disconnect   /reports/turret-disconnect
```

---

## License

Proprietary — All rights reserved.
