# Architecture - Turret Command Center

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         BROWSER (Client)                            │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │                     React Application                        │   │
│  │                                                              │   │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────────────────┐ │   │
│  │  │   Pages    │  │ Components │  │    State Management    │ │   │
│  │  │            │  │            │  │                        │ │   │
│  │  │ - Login    │  │ - Layout   │  │ - React Query (Server) │ │   │
│  │  │ - Dashboard│  │ - Sidebar  │  │ - useState (Local)     │ │   │
│  │  │ - Analytics│  │ - Tables   │  │ - useRef (WebSocket)   │ │   │
│  │  │ - Reports  │  │ - Charts   │  │ - localStorage (Auth)  │ │   │
│  │  │ - Users    │  │ - Modals   │  │ - sessionStorage (CRM) │ │   │
│  │  │ - Devices  │  │ - Maps     │  │                        │ │   │
│  │  │ - CRM      │  │ - Forms    │  │                        │ │   │
│  │  └─────┬──────┘  └─────┬──────┘  └───────────┬────────────┘ │   │
│  │        │               │                      │              │   │
│  │  ┌─────▼───────────────▼──────────────────────▼────────────┐ │   │
│  │  │                  Custom Hooks Layer                      │ │   │
│  │  │                                                          │ │   │
│  │  │  useTurrets  useUsers  useRoles  usePermissions          │ │   │
│  │  │  useDevices  useHostConfigs  useChannels                 │ │   │
│  │  │  useRolePermissions  useTopDealers  useDebounce          │ │   │
│  │  └──────────────────────┬───────────────────────────────────┘ │   │
│  │                         │                                     │   │
│  │  ┌──────────────────────▼───────────────────────────────────┐ │   │
│  │  │                   API / Auth Layer                        │ │   │
│  │  │                                                          │ │   │
│  │  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐  │ │   │
│  │  │  │  apiFetch()  │  │   auth.ts   │  │  WebSocket      │  │ │   │
│  │  │  │  (HTTP)      │  │  (JWT/RBAC) │  │  (STOMP/SockJS) │  │ │   │
│  │  │  └──────┬───────┘  └──────┬──────┘  └────────┬────────┘  │ │   │
│  │  └─────────┼─────────────────┼──────────────────┼───────────┘ │   │
│  └────────────┼─────────────────┼──────────────────┼─────────────┘   │
└───────────────┼─────────────────┼──────────────────┼─────────────────┘
                │                 │                  │
         ┌──────▼─────────────────▼──────────────────▼─────────────────┐
         │                    BACKEND SERVER                            │
         │                  (Spring Boot / Java)                        │
         │                                                             │
         │  ┌────────────┐  ┌────────────┐  ┌────────────────────────┐ │
         │  │  REST API   │  │  Auth API   │  │  WebSocket Broker     │ │
         │  │  :8083      │  │  /auth/*    │  │  /ws/websocket        │ │
         │  └────────────┘  └────────────┘  └────────────────────────┘ │
         │                                                             │
         │  ┌──────────────────────────────────────────────────────┐   │
         │  │                    Database                           │   │
         │  │  Turrets | Users | Roles | Permissions | Devices     │   │
         │  │  Audit Logs | Sessions | Host Configs                │   │
         │  └──────────────────────────────────────────────────────┘   │
         └─────────────────────────────────────────────────────────────┘
```

---

## Application Layer Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Presentation Layer                        │
│                                                                  │
│   Pages (Route-level components with lazy loading)               │
│   ├── Login.tsx                                                  │
│   ├── Index.tsx (Dashboard)                                      │
│   ├── Analytics.tsx (Turret Management)                          │
│   ├── TurretLocation.tsx (Map)                                   │
│   ├── DeviceManagement.tsx                                       │
│   ├── HostConfigManagement.tsx                                   │
│   ├── UserManagement.tsx                                         │
│   ├── Profile.tsx                                                │
│   └── reports/                                                   │
│       ├── AuditReport.tsx                                        │
│       ├── LoginLogoutAuditReport.tsx                              │
│       ├── IPPhoneAuditReport.tsx                                  │
│       ├── IPPhoneDisconnectReport.tsx                             │
│       └── TurretDisconnectReport.tsx                              │
├──────────────────────────────────────────────────────────────────┤
│                        Component Layer                           │
│                                                                  │
│   Shared Components                                              │
│   ├── AppLayout.tsx          (Shell: sidebar + header + content) │
│   ├── AppSidebar.tsx         (Navigation with permission filter) │
│   ├── AppHeader.tsx          (Page title + breadcrumb)           │
│   ├── TurretDashboard.tsx    (WebSocket real-time monitoring)    │
│   ├── TurretLocationMap.tsx  (Leaflet + PMTiles map, grid panel) │
│   ├── CRM.tsx                (WebSocket CRM deals dashboard)     │
│   ├── CallStatsChart.tsx     (Multi-type chart component)        │
│   ├── PageStatsHeader.tsx    (Stats bar with mini charts)        │
│   ├── TablePagination.tsx    (Reusable pagination controls)      │
│   ├── ErrorBoundary.tsx      (React error boundary)              │
│   └── ThemeToggle.tsx        (Dark/Light mode switch)            │
│                                                                  │
│   Domain Components (CRUD Modules)                               │
│   ├── analytics/   (Turret table, create/update modals, CSV)    │
│   ├── users/       (User table, create/update modals)           │
│   ├── roles/       (Role table, create/update modals, perms)    │
│   ├── permissions/ (Permission table, create/update modals)     │
│   ├── devices/     (Device table, create/update modals)         │
│   ├── hostConfig/  (Host config table, create/update modals)    │
│   └── charts/      (Status, State, Activity charts)             │
│                                                                  │
│   UI Primitives (shadcn/ui)                                      │
│   └── ui/          (60+ pre-built Radix UI components)          │
├──────────────────────────────────────────────────────────────────┤
│                         Hook Layer                               │
│                                                                  │
│   Data Hooks (React Query)                                       │
│   ├── useTurrets.ts          (Turret CRUD + mutations)          │
│   ├── useUsers.ts            (User CRUD + search)               │
│   ├── useRoles.ts            (Role CRUD + search)               │
│   ├── usePermissions.ts      (Permission CRUD + search)         │
│   ├── useRolePermissions.ts  (Role-Permission mapping)          │
│   ├── useDevices.ts          (Device CRUD)                      │
│   ├── useHostConfigs.ts      (Host config CRUD)                 │
│   ├── useTopDealers.ts       (Dashboard summary)                │
│   └── useChannels.ts         (Turret channels)                  │
│                                                                  │
│   Utility Hooks                                                  │
│   ├── useDebounce.ts         (Input debouncing - 300ms)         │
│   ├── usePagination.ts       (Pagination state management)      │
│   └── use-toast.ts           (Toast notification hook)          │
├──────────────────────────────────────────────────────────────────┤
│                       Service Layer                              │
│                                                                  │
│   ├── lib/api.ts             (HTTP client + token injection)    │
│   ├── lib/auth.ts            (JWT auth + RBAC + token refresh)  │
│   ├── lib/excelExport.ts     (CSV/Excel export utilities)       │
│   └── lib/utils.ts           (Tailwind cn() helper)             │
├──────────────────────────────────────────────────────────────────┤
│                        Type Layer                                │
│                                                                  │
│   └── types/userManagement.ts (Shared TypeScript interfaces)    │
└──────────────────────────────────────────────────────────────────┘
```

---

## Authentication & Authorization Flow

```
                    ┌──────────────┐
                    │  User Opens  │
                    │     App      │
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
                    │  Is Token    │
                    │  Present?    │
                    └──────┬───────┘
                           │
                  ┌────────┴────────┐
                  │                 │
               No │              Yes│
                  │                 │
           ┌──────▼──────┐  ┌──────▼──────┐
           │  Show Login  │  │  Decode JWT │
           │    Page      │  │  Check Exp  │
           └──────┬───────┘  └──────┬──────┘
                  │                 │
           ┌──────▼──────┐  ┌──────┴──────────┐
           │ POST /login  │  │  Expiring Soon? │
           │ username/pwd │  │  (< 60 seconds) │
           └──────┬───────┘  └──────┬──────────┘
                  │                 │
           ┌──────▼──────┐   ┌─────┴─────┐
           │  Store JWT   │   │           │
           │  + Refresh   │  Yes         No
           │  + User Info │   │           │
           └──────┬───────┘   │    ┌──────▼──────┐
                  │     ┌─────▼────┐│ Use Current │
                  │     │ Refresh  ││   Token     │
                  │     │ Token    │└──────┬──────┘
                  │     └─────┬────┘       │
                  │           │            │
           ┌──────▼───────────▼────────────▼──────┐
           │         Route to Dashboard            │
           │    (First Permitted Page)             │
           └──────────────────┬────────────────────┘
                              │
                     ┌────────▼────────┐
                     │  ProtectedRoute │
                     │  Check Permission│
                     └────────┬────────┘
                              │
                    ┌─────────┴─────────┐
                    │                   │
                 Allowed            Denied
                    │                   │
             ┌──────▼──────┐    ┌───────▼──────┐
             │  Render Page │    │ Access Denied│
             └─────────────┘    └──────────────┘
```

---

## Data Flow Architecture

### HTTP Request Flow

```
  Component                Hook                    API Layer              Server
     │                      │                         │                     │
     │  user action         │                         │                     │
     ├─────────────────────►│                         │                     │
     │                      │  useMutation()          │                     │
     │                      ├────────────────────────►│                     │
     │                      │                         │  ensureValidToken() │
     │                      │                         ├─────────┐          │
     │                      │                         │  check   │          │
     │                      │                         │  expiry  │          │
     │                      │                         │◄─────────┘          │
     │                      │                         │                     │
     │                      │                         │  fetch() + Bearer   │
     │                      │                         ├────────────────────►│
     │                      │                         │                     │
     │                      │                         │  JSON response      │
     │                      │                         │◄────────────────────┤
     │                      │                         │                     │
     │                      │  onSuccess:             │                     │
     │                      │  invalidateQueries()    │                     │
     │                      │◄────────────────────────┤                     │
     │                      │                         │                     │
     │  re-render with      │                         │                     │
     │  new data            │                         │                     │
     │◄─────────────────────┤                         │                     │
     │                      │                         │                     │
```

### WebSocket Data Flow

```
  Backend Server              STOMP Broker             Browser Client
       │                          │                         │
       │  Turret state change     │                         │
       ├─────────────────────────►│                         │
       │                          │                         │
       │                          │  /topic/turret-events   │
       │                          ├────────────────────────►│
       │                          │                         │  Parse JSON
       │                          │                         │  Update lineDataMap
       │                          │                         │  Check call state
       │                          │                         │  Play/stop audio
       │                          │                         │  Re-render cards
       │                          │                         │
       │  Turret disconnects      │                         │
       ├─────────────────────────►│                         │
       │                          │  /queue/turret-connections
       │                          ├────────────────────────►│
       │                          │                         │  Remove turret
       │                          │                         │  Show dialog
       │                          │                         │  Play hooter
       │                          │                         │
       │  CRM deal event         │                         │
       ├─────────────────────────►│                         │
       │                          │  /queue/deals-{user}    │
       │                          ├────────────────────────►│
       │                          │                         │  Show deal modal
       │                          │                         │  Update deals table
       │                          │                         │  Toast notification
```

---

## Component Hierarchy

```
<App>
├── <QueryClientProvider>
│   └── <ThemeProvider>
│       └── <TooltipProvider>
│           ├── <Toaster />
│           ├── <Sonner />
│           └── <BrowserRouter basename="/myapp">
│               └── <Routes>
│                   ├── "/" → <Login />
│                   └── "/*" → <AuthGuard>
│                       └── <AppLayout>
│                           ├── <AppSidebar items={navItems} />
│                           ├── <AppHeader />
│                           └── <ErrorBoundary>
│                               └── <Suspense fallback={<PageLoader />}>
│                                   └── <ProtectedRoute permission="...">
│                                       └── <LazyLoadedPage />
│                                           ├── <PageStatsHeader />
│                                           ├── <DataTable />
│                                           ├── <CreateModal />
│                                           └── <UpdateModal />
│                                   </ProtectedRoute>
│                               </Suspense>
│                           </ErrorBoundary>
│                       </AppLayout>
│                   </AuthGuard>
│               </Routes>
│           </BrowserRouter>
│       </TooltipProvider>
│   </ThemeProvider>
</QueryClientProvider>
```

---

## State Management Strategy

```
┌──────────────────────────────────────────────────────────────┐
│                    State Management Map                       │
├─────────────────┬────────────────────┬───────────────────────┤
│   State Type    │   Technology       │   Where Used          │
├─────────────────┼────────────────────┼───────────────────────┤
│ Server State    │ TanStack React     │ All CRUD data:        │
│ (API data)      │ Query              │ turrets, users,       │
│                 │                    │ roles, permissions,   │
│                 │                    │ devices, reports      │
├─────────────────┼────────────────────┼───────────────────────┤
│ Auth State      │ localStorage       │ JWT tokens, user      │
│ (Persistent)    │                    │ object, permissions   │
├─────────────────┼────────────────────┼───────────────────────┤
│ Session State   │ sessionStorage     │ CRM deals data        │
│ (Tab-scoped)    │                    │ (persists per tab)    │
├─────────────────┼────────────────────┼───────────────────────┤
│ UI State        │ React useState     │ Modals, filters,      │
│ (Component)     │                    │ search terms, tabs,   │
│                 │                    │ view modes            │
├─────────────────┼────────────────────┼───────────────────────┤
│ Real-Time State │ React useState +   │ WebSocket turret      │
│ (WebSocket)     │ useRef             │ status, line data,    │
│                 │                    │ connection state,     │
│                 │                    │ CRM messages          │
├─────────────────┼────────────────────┼───────────────────────┤
│ Theme State     │ next-themes        │ Dark/Light mode       │
│ (CSS class)     │ (localStorage)     │ preference            │
├─────────────────┼────────────────────┼───────────────────────┤
│ Map State       │ Leaflet refs +     │ Map instance,         │
│ (Imperative)    │ localStorage       │ markers, PMTiles URL  │
└─────────────────┴────────────────────┴───────────────────────┘
```

---

## CRUD Module Pattern

Every entity follows the same architectural pattern:

```
┌────────────────────────────────────────────────────┐
│                  CRUD Module Pattern                │
│                                                    │
│   Page (e.g., Analytics.tsx)                       │
│   ├── Imports custom hook (useTurrets)             │
│   ├── Manages modal open/close state               │
│   ├── Renders:                                     │
│   │   ├── PageStatsHeader (stats + charts)         │
│   │   ├── DataTable (sortable, paginated)          │
│   │   ├── CreateModal (form + validation)          │
│   │   └── UpdateModal (pre-filled form)            │
│   │                                                │
│   Custom Hook (e.g., useTurrets.ts)                │
│   ├── useQuery → GET /endpoint                     │
│   ├── useMutation (create) → POST /endpoint        │
│   ├── useMutation (update) → PUT /endpoint/{id}    │
│   ├── useMutation (delete) → DELETE /endpoint/{id} │
│   ├── Auto-invalidates queries on mutation success  │
│   └── Shows toast on success/error                 │
│                                                    │
│   Entities Using This Pattern:                     │
│   ├── Turrets     (analytics/)                     │
│   ├── Users       (users/)                         │
│   ├── Roles       (roles/)                         │
│   ├── Permissions (permissions/)                   │
│   ├── Devices     (devices/)                       │
│   └── Host Configs (hostConfig/)                   │
└────────────────────────────────────────────────────┘
```

---

## Network Architecture

```
┌────────────────────────────────────────────────┐
│              Client (Browser)                   │
│              Port: 8080                         │
│              Base: /myapp/                      │
└──────┬───────────────────────────┬──────────────┘
       │                           │
       │  HTTP (REST API)          │  WebSocket (STOMP)
       │  Bearer JWT               │  SockJS + STOMP.js
       │                           │
┌──────▼───────────────────────────▼──────────────┐
│              Backend Server                      │
│              Port: 8083                          │
│                                                  │
│  ┌────────────────────┐  ┌─────────────────────┐ │
│  │    REST Endpoints   │  │  WebSocket Broker   │ │
│  │                     │  │                     │ │
│  │  /auth/login        │  │  /ws/websocket      │ │
│  │  /auth/refresh      │  │                     │ │
│  │  /auth/logout       │  │  Topics:            │ │
│  │  /turrets           │  │  /topic/turret-     │ │
│  │  /turrets/active    │  │    events           │ │
│  │  /ipPhones          │  │  /topic/disconnect- │ │
│  │  /roles             │  │    warning          │ │
│  │  /role-permissions  │  │  /queue/turret-     │ │
│  │  /audit/filter      │  │    connections      │ │
│  │  /dashboard/summary │  │  /queue/deals-      │ │
│  │  /host-ip-configs   │  │    {username}       │ │
│  │  /location          │  │                     │ │
│  └────────────────────┘  └─────────────────────┘ │
│                                                  │
│  ┌──────────────────────────────────────────┐    │
│  │              Database                     │    │
│  └──────────────────────────────────────────┘    │
└──────────────────────────────────────────────────┘
```

---

## File Dependencies Graph

```
main.tsx
└── App.tsx
    ├── lib/auth.ts ─────────────── (JWT, permissions, login/logout)
    │   └── lib/api.ts ──────────── (API_BASE_URL, endpoints)
    │
    ├── components/AppLayout.tsx
    │   ├── components/AppSidebar.tsx
    │   │   └── lib/auth.ts ──── (logout, permissions)
    │   └── components/AppHeader.tsx
    │
    ├── pages/Login.tsx
    │   └── lib/auth.ts ──── (login)
    │
    ├── pages/Index.tsx (Dashboard)
    │   └── components/TurretDashboard.tsx
    │       ├── lib/api.ts ──── (apiFetch, WS_BROKER_URL)
    │       ├── components/CallStatsChart.tsx
    │       └── @stomp/stompjs ──── (dynamic import)
    │
    ├── pages/Analytics.tsx
    │   ├── hooks/useTurrets.ts
    │   │   └── lib/api.ts ──── (apiFetch, ENDPOINTS)
    │   ├── components/analytics/TurretTable.tsx
    │   ├── components/analytics/CreateTurretModal.tsx
    │   ├── components/analytics/UpdateTurretModal.tsx
    │   └── components/analytics/UploadCSVModal.tsx
    │
    ├── pages/UserManagement.tsx
    │   ├── hooks/useUsers.ts
    │   ├── hooks/useRoles.ts
    │   ├── hooks/usePermissions.ts
    │   ├── components/users/*
    │   ├── components/roles/*
    │   └── components/permissions/*
    │
    ├── pages/TurretLocation.tsx
    │   └── components/TurretLocationMap.tsx
    │       ├── leaflet
    │       ├── protomaps-leaflet ──── (PMTiles rendering, offline)
    │       ├── lib/api.ts + lib/auth.ts
    │       ├── Radial overlay ──── (≤8 turrets: SVG lines + icons)
    │       └── Grid panel ──── (>8 turrets: search, filter, 2-col grid)
    │
    ├── pages/reports/*.tsx
    │   ├── lib/api.ts ──── (apiFetch, ENDPOINTS)
    │   ├── lib/excelExport.ts ──── (CSV/Excel export)
    │   └── hooks/useDebounce.ts
    │
    └── components/CRM.tsx
        ├── lib/api.ts ──── (WS_BROKER_URL)
        └── @stomp/stompjs ──── (dynamic import)
```

---

## Security Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                     Security Layers                          │
│                                                              │
│  Layer 1: Route Protection                                   │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  AuthGuard                                             │  │
│  │  ├── Checks isAuthenticated() (token exists)           │  │
│  │  └── Redirects to /login if unauthenticated            │  │
│  │                                                        │  │
│  │  ProtectedRoute                                        │  │
│  │  ├── Checks hasPermission(path) for current user       │  │
│  │  └── Shows <AccessDenied /> if unauthorized            │  │
│  └────────────────────────────────────────────────────────┘  │
│                                                              │
│  Layer 2: API Security                                       │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  apiFetch() wrapper                                    │  │
│  │  ├── Calls ensureValidToken() before every request     │  │
│  │  ├── Injects Authorization: Bearer <token>             │  │
│  │  ├── On 401: attempts refreshAccessToken()             │  │
│  │  ├── On refresh success: retries original request      │  │
│  │  └── On refresh failure: redirects to login            │  │
│  └────────────────────────────────────────────────────────┘  │
│                                                              │
│  Layer 3: Token Management                                   │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  Proactive Refresh                                     │  │
│  │  ├── Decodes JWT to read exp claim                     │  │
│  │  ├── If token expires within 60 seconds → refresh      │  │
│  │  ├── Singleton promise prevents concurrent refreshes   │  │
│  │  └── Stores new tokens in localStorage                 │  │
│  └────────────────────────────────────────────────────────┘  │
│                                                              │
│  Layer 4: UI Permission Filtering                            │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  Sidebar Navigation                                    │  │
│  │  ├── Only shows menu items user has permission for     │  │
│  │  └── Reads permissions from stored user object         │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

---

## Build & Bundle Architecture

```
Source Code (TypeScript + JSX)
        │
        ▼
┌──────────────────────┐
│       Vite 7.3       │
│   (Build Tool)       │
│                      │
│  ├── SWC Compiler    │  (Fast TypeScript/JSX → JS)
│  ├── React Plugin    │  (HMR, Fast Refresh)
│  ├── Path Aliases    │  (@ → ./src)
│  └── Base Path       │  (/myapp/)
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│   Code Splitting     │
│                      │
│  Entry Chunk:        │
│  ├── React           │
│  ├── React Router    │
│  ├── React Query     │
│  ├── App Shell       │
│  └── Login Page      │
│                      │
│  Lazy Chunks:        │
│  ├── Dashboard       │  (loaded on navigate)
│  ├── Analytics       │  (loaded on navigate)
│  ├── Map + Leaflet   │  (loaded on navigate)
│  ├── Reports (x5)    │  (loaded on navigate)
│  ├── UserManagement  │  (loaded on navigate)
│  ├── CRM             │  (loaded on navigate)
│  └── STOMP.js        │  (dynamic import)
│                      │
│  Vendor Chunks:      │
│  ├── Radix UI        │
│  ├── Recharts        │
│  ├── Leaflet         │
│  └── XLSX            │
│                      │
│  Font Assets:        │
│  ├── @fontsource/    │  (Local fonts, no CDN)
│  │   orbitron        │  (woff2, bundled)
│  │   rajdhani        │  (woff2, bundled)
│  └── 20 woff2 files  │  (works fully offline)
└──────────────────────┘
           │
           ▼
    dist/ (Static Files)
    ├── index.html
    ├── assets/*.js
    ├── assets/*.css
    ├── assets/*.woff2   (local fonts)
    └── tiles/ (PMTiles)
```

---

## TurretLocationMap Rendering Strategy

```
  Marker Clicked → Fetch turrets for location
         │
         ▼
  ┌──────────────────────┐
  │  turrets.length?     │
  └──────┬───────────────┘
         │
    ┌────┴────────────┐
    │                 │
  ≤ 8              > 8
    │                 │
    ▼                 ▼
 Radial View      Grid Panel
 ┌──────────┐    ┌────────────────────┐
 │ SVG lines│    │ 420x500px panel    │
 │ from     │    │ ┌─ Header ───────┐ │
 │ marker   │    │ │ Title + Count  │ │
 │ to each  │    │ │ Active/Inactive│ │
 │ turret   │    │ ├─ Toolbar ─────┤ │
 │ icon     │    │ │ Search input   │ │
 │          │    │ │ Status filters │ │
 │ Inline   │    │ ├─ Body ────────┤ │
 │ animation│    │ │ 2-col grid    │ │
 │ delays   │    │ │ Scrollable    │ │
 │          │    │ │ Turret cards  │ │
 └──────────┘    │ ├─ Footer ──────┤ │
                 │ │ X of Y shown  │ │
                 │ └───────────────┘ │
                 └────────────────────┘
         │
         ▼
  Hover/Click turret → Detail Card (250x280px)
  Shows: ID, IP, Port, Profile, Channels, Status
```

---

## Testing Architecture

```
┌──────────────────────────────────────────────────────────┐
│                   Testing Stack                           │
│                                                          │
│  Framework: Vitest (v3.x)                                │
│  UI Testing: @testing-library/react                      │
│  Environment: jsdom                                      │
│  Coverage: 165 tests across 18 test files                │
│                                                          │
│  Test Categories:                                        │
│  ├── Unit Tests                                          │
│  │   ├── lib/api.test.ts          (API client)           │
│  │   ├── lib/auth.test.ts         (JWT auth, 30 tests)   │
│  │   ├── lib/utils.test.ts        (Utilities)            │
│  │   ├── lib/excelExport.test.ts  (CSV export, 17 tests) │
│  │   └── types/userManagement.test.ts (Type guards)      │
│  │                                                       │
│  ├── Hook Tests                                          │
│  │   ├── useTurrets.test.tsx       (CRUD mutations)      │
│  │   ├── useTopDealers.test.tsx    (Dashboard summary)   │
│  │   ├── usePagination.test.ts     (Pagination logic)    │
│  │   ├── useUsers.test.tsx         (User CRUD)           │
│  │   ├── useRoles.test.tsx         (Role CRUD)           │
│  │   └── usePermissions.test.tsx   (Permission CRUD)     │
│  │                                                       │
│  ├── Component Tests                                     │
│  │   ├── AppSidebar.test.tsx       (Navigation)          │
│  │   ├── CallStatsChart.test.tsx   (Charts)              │
│  │   └── PageStatsHeader.test.tsx  (Stats header)        │
│  │                                                       │
│  └── Page Tests                                          │
│      ├── App.test.tsx              (Routing)             │
│      ├── Analytics.test.tsx        (Turret management)   │
│      └── UserManagement.test.tsx   (User/Role/Perm tabs) │
│                                                          │
│  Test Utilities:                                         │
│  └── test/test-utils.tsx                                 │
│      ├── renderWithProviders()  (QueryClient wrapper)    │
│      └── createQueryWrapper()   (Hook test wrapper)      │
└──────────────────────────────────────────────────────────┘
```

---

## Known Architectural Limitations

### Current Issues

1. **No shared type definitions** - `Turret` interface is duplicated in `useTurrets.ts`, `TurretLocationMap.tsx`, and `TurretDashboard.tsx`

2. **WebSocket logic in components** - STOMP connection/subscription logic lives inside `TurretDashboard.tsx` and `CRM.tsx` instead of a shared service or custom hook

3. **Duplicated auth logic** - Token refresh/retry logic exists in both `apiFetch()` and `TurretLocationMap.tsx` (manual fetch with token handling)

4. **No centralized error handling** - Each component handles API errors independently with different patterns

5. **Large monolithic components** - `TurretDashboard.tsx` (865 lines) and `TurretLocationMap.tsx` (~780 lines) should be decomposed

### Recommended Improvements

```
Future Architecture Improvements:
├── types/
│   ├── turret.ts          (Shared Turret types)
│   ├── user.ts            (Shared User types)
│   ├── api.ts             (API response types)
│   └── websocket.ts       (WebSocket message types)
├── services/
│   ├── websocket.ts       (Shared WebSocket service)
│   └── errorHandler.ts    (Centralized error handling)
├── hooks/
│   ├── useWebSocket.ts    (Shared WebSocket hook)
│   └── useErrorHandler.ts (Error handling hook)
└── __tests__/
    ├── hooks/             (Hook unit tests)
    ├── components/        (Component tests)
    └── e2e/               (End-to-end tests)
```
