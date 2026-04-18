# Turret Command Center

An enterprise-grade VoIP turret management system with real-time monitoring, RBAC, audit reporting, and geospatial visualization.

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Backend](#backend)
  - [Setup & Configuration](#backend-setup--configuration)
  - [Modules](#modules)
  - [Database Schema](#database-schema)
  - [API Reference](#api-reference)
  - [WebSocket Protocol](#websocket-protocol)
  - [Authentication Flow](#authentication-flow)
  - [Seeded Data](#seeded-data)
- [Frontend](#frontend)
  - [Setup & Configuration](#frontend-setup--configuration)
  - [Pages & Routes](#pages--routes)
  - [Real-Time Features](#real-time-features)
  - [Custom Hooks](#custom-hooks)
- [Environment Variables](#environment-variables)
- [Default Credentials](#default-credentials)

---

## Overview

Turret Command Center is a full-stack web application for monitoring and managing enterprise VoIP turret systems. It provides:

- **Real-time turret monitoring** via WebSocket STOMP — call states, line activity, disconnect alerts with audio alarms
- **Turret management** with a live call state column in the management table (Idle / Ringing / Active / On Hold)
- **Device management** for IP phones and network host configurations
- **Role-based access control** (RBAC) with page-level permissions assignable per role
- **Five audit report pages** with date filtering, search, server-side pagination, and Excel export
- **Interactive geospatial map** with turret location markers
- **Mock data simulator** — no physical turrets required for development

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Browser (React + Vite)                 │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │  REST API    │  │  WebSocket   │  │  localStorage │  │
│  │  (JWT Auth)  │  │  (STOMP)     │  │  (JWT Tokens) │  │
│  └──────┬───────┘  └──────┬───────┘  └───────────────┘  │
└─────────┼─────────────────┼───────────────────────────────┘
          │ HTTP            │ ws://
          ▼                 ▼
┌─────────────────────────────────────────────────────────┐
│              NestJS Backend  (port 8083)                  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐  │
│  │  Auth    │ │ Turrets  │ │ Reports  │ │ WebSocket  │  │
│  │  Module  │ │ Module   │ │ Module   │ │  (STOMP)   │  │
│  └──────────┘ └──────────┘ └──────────┘ └────────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐  │
│  │  Users   │ │ Devices  │ │Dashboard │ │   Mock     │  │
│  │  Roles   │ │ Configs  │ │   CRM    │ │ Simulator  │  │
│  └──────────┘ └──────────┘ └──────────┘ └────────────┘  │
│                        TypeORM ORM                        │
└─────────────────────────┬───────────────────────────────┘
                          │
                          ▼
                  ┌───────────────┐
                  │  MySQL 8.x    │
                  │  (turret_db)  │
                  └───────────────┘
```

---

## Tech Stack

### Backend

| Category | Technology |
|----------|-----------|
| **Framework** | NestJS 10 |
| **Language** | TypeScript 5.3 |
| **ORM** | TypeORM 0.3 |
| **Database** | MySQL 8 (mysql2 driver) |
| **Authentication** | JWT — access token 1h + refresh token 7d (Passport + passport-jwt) |
| **WebSocket** | Native `ws` package with custom STOMP frame parser |
| **Task Scheduler** | `@nestjs/schedule` (Cron jobs for mock simulator) |
| **Validation** | class-validator + class-transformer |
| **API Docs** | Swagger UI at `/swagger` |
| **CSV Parsing** | csv-parse |
| **File Upload** | Multer (multipart/form-data) |
| **Password Hashing** | bcrypt (12 rounds) |

### Frontend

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
| **Fonts** | Orbitron (headings) + Rajdhani (body) |

---

## Project Structure

```
web/
├── README.md                            ← This file
│
├── frontend/                            ← React + Vite SPA
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/                      ← shadcn/ui components (60+)
│   │   │   ├── analytics/               ← TurretTable, Create/Update/Upload modals
│   │   │   ├── users/                   ← User CRUD components
│   │   │   ├── roles/                   ← Role CRUD + permission assignment
│   │   │   ├── permissions/             ← Permission CRUD
│   │   │   ├── devices/                 ← IP phone management
│   │   │   ├── hostConfig/              ← Host IP configuration
│   │   │   ├── skeletons/               ← Loading placeholder components
│   │   │   ├── TurretDashboard.tsx      ← Real-time STOMP monitoring dashboard
│   │   │   ├── TurretLocationMap.tsx    ← PMTiles-based geospatial map
│   │   │   ├── CallStatsChart.tsx       ← Call statistics charts
│   │   │   ├── PageStatsHeader.tsx      ← Stats header with mini Recharts
│   │   │   ├── AppSidebar.tsx           ← Collapsible navigation (permission-filtered)
│   │   │   └── AppHeader.tsx            ← Top bar with theme toggle
│   │   ├── pages/
│   │   │   ├── Login.tsx                ← JWT authentication
│   │   │   ├── Index.tsx                ← Dashboard (real-time STOMP monitoring)
│   │   │   ├── Analytics.tsx            ← Turret management + live call state overlay
│   │   │   ├── TurretLocation.tsx       ← Interactive map with turret markers
│   │   │   ├── DeviceManagement.tsx     ← IP phone CRUD
│   │   │   ├── HostConfigManagement.tsx ← Network host configuration CRUD
│   │   │   ├── UserManagement.tsx       ← Users / Roles / Permissions (tabbed)
│   │   │   ├── Profile.tsx              ← User profile + assigned turret details
│   │   │   ├── NotFound.tsx             ← 404 page
│   │   │   └── reports/
│   │   │       ├── AuditReport.tsx               ← Call audit (paginated + filtered)
│   │   │       ├── LoginLogoutAuditReport.tsx     ← Session audit (paginated)
│   │   │       ├── IPPhoneAuditReport.tsx         ← IP phone activity
│   │   │       ├── IPPhoneDisconnectReport.tsx    ← Phone disconnect events
│   │   │       └── TurretDisconnectReport.tsx     ← Turret disconnect events
│   │   ├── hooks/
│   │   │   ├── useTurrets.ts       ← Turret CRUD (React Query)
│   │   │   ├── useUsers.ts         ← User management
│   │   │   ├── useRoles.ts         ← Role management
│   │   │   ├── usePermissions.ts   ← Permission management
│   │   │   ├── useRolePermissions.ts
│   │   │   ├── useDevices.ts       ← IP phone CRUD
│   │   │   ├── useHostConfigs.ts   ← Host config CRUD
│   │   │   ├── useDebounce.ts      ← 300ms debounced search
│   │   │   └── usePagination.ts    ← Client-side pagination state
│   │   └── lib/
│   │       ├── api.ts              ← API client, ENDPOINTS map, fetch wrapper
│   │       ├── auth.ts             ← JWT storage, refresh, permission checks
│   │       └── excelExport.ts      ← CSV/Excel export helpers (xlsx)
│   ├── vite.config.ts              ← Base path /myapp/, port 8080, PMTiles headers
│   ├── tailwind.config.ts
│   └── package.json
│
└── backend/                             ← NestJS REST + WebSocket API
    ├── src/
    │   ├── main.ts                      ← Bootstrap, STOMP attach, ECONNRESET handler
    │   ├── app.module.ts                ← Root module, TypeORM MySQL config
    │   ├── entities/
    │   │   ├── user.entity.ts           ← + turretName column
    │   │   ├── role.entity.ts
    │   │   ├── permission.entity.ts
    │   │   ├── role-permission.entity.ts
    │   │   ├── refresh-token.entity.ts
    │   │   ├── location.entity.ts
    │   │   ├── turret.entity.ts
    │   │   ├── turret-disconnect.entity.ts   ← + callId, lineNo, partyNumber
    │   │   ├── turret-login-logout.entity.ts ← + turretName, loginState, logoutState, status
    │   │   ├── ip-phone.entity.ts
    │   │   ├── ip-phone-audit.entity.ts      ← deviceIdentifier, callId, state, callDisconnectDateTime
    │   │   ├── ip-phone-disconnect.entity.ts ← deviceIdentifier, callId, reson (typo preserved)
    │   │   ├── host-ip-config.entity.ts
    │   │   ├── call-audit.entity.ts          ← callId, lineName, callDuration, callDirection, etc.
    │   │   └── crm-deal.entity.ts
    │   ├── modules/
    │   │   ├── auth/                    ← Login, logout, refresh, JWT strategy, SeedService
    │   │   ├── users/                   ← CRUD + GET /users/username/:username
    │   │   ├── roles/
    │   │   ├── permissions/
    │   │   ├── role-permissions/
    │   │   ├── turrets/                 ← CRUD + CSV upload + GET /turrets/turretName/:name
    │   │   ├── devices/
    │   │   ├── host-configs/
    │   │   ├── locations/
    │   │   ├── reports/                 ← Call audit, sessions (paginated), disconnect reports
    │   │   ├── dashboard/
    │   │   ├── crm/
    │   │   └── websocket/               ← StompService (native ws) + MockSimulatorService
    │   └── common/
    │       ├── guards/jwt-auth.guard.ts
    │       ├── filters/http-exception.filter.ts
    │       └── dto/paged-response.dto.ts
    ├── .env
    └── package.json
```

---

## Quick Start

### Prerequisites

- **Node.js** >= 18.x
- **MySQL** 8.x running locally
- **npm** >= 9.x

### 1 — Create the database

```sql
CREATE DATABASE turret_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2 — Start the backend

```bash
cd backend

# Create environment file
cat > .env << 'EOF'
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_password
DB_DATABASE=turret_db
JWT_SECRET=change-this-secret
JWT_EXPIRES_IN=1h
JWT_REFRESH_SECRET=change-this-refresh-secret
JWT_REFRESH_EXPIRES_IN=7d
PORT=8083
NODE_ENV=development
EOF

npm install
npm run start:dev
```

Backend starts on **http://localhost:8083**  
Swagger docs at **http://localhost:8083/swagger**

On first startup, `SeedService` automatically creates all tables, permissions, roles, users, mock turrets, and sample report data.

### 3 — Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend starts on **http://localhost:8080/myapp/**

### 4 — Log in

```
URL      : http://localhost:8080/myapp/
Username : admin
Password : admin123
```

---

## Backend

### Backend Setup & Configuration

Create `backend/.env`:

```env
# Database
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_password
DB_DATABASE=turret_db

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=1h
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-in-production
JWT_REFRESH_EXPIRES_IN=7d

# App
PORT=8083
NODE_ENV=development
```

> `synchronize: true` is active when `NODE_ENV !== production`. TypeORM auto-creates and alters tables on startup. Set `NODE_ENV=production` to disable automatic schema changes.

### Backend Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `start:dev` | `npm run start:dev` | Watch mode with hot reload |
| `build` | `npm run build` | Compile TypeScript to `dist/` |
| `start:prod` | `npm run start:prod` | Run compiled production build |
| `start:debug` | `npm run start:debug` | Debug mode |

---

### Modules

| Module | Controller prefix | Responsibility |
|--------|-------------------|----------------|
| **AuthModule** | `/auth` | Login, logout, token refresh, JWT strategy, data seeding |
| **UsersModule** | `/users` | User CRUD, profile lookup by username |
| **RolesModule** | `/roles` | Role CRUD |
| **PermissionsModule** | `/permissions` | Permission CRUD |
| **RolePermissionsModule** | `/role-permissions` | Assign/revoke permissions on roles |
| **TurretsModule** | `/turrets` | Turret CRUD, CSV bulk upload, lookup by name |
| **DevicesModule** | `/ipPhones` | IP phone CRUD |
| **HostConfigsModule** | `/host-ip-configs` | Host IP configuration CRUD |
| **LocationsModule** | `/location` | Location CRUD |
| **ReportsModule** | *(see API reference)* | Call audit, login/logout sessions, disconnect reports |
| **DashboardModule** | `/dashboard` | Summary statistics |
| **CrmModule** | `/crm` | CRM deal CRUD |
| **WebsocketModule** | `/ws/websocket` | STOMP server (native `ws`) + mock simulator cron jobs |

---

### Database Schema

```
users                    roles                permissions
────────────────────     ────────────────     ────────────────────
id PK                    id PK                id PK
username (unique)        roleName             permissionName
password (select:false)  created_on           description
name                                          created_on
phone_no
gender                   user_roles (join)    role_permissions (join)
turret_name              ─────────────────    ────────────────────
active                   user_id FK→users     role_id FK→roles
created_on               role_id FK→roles     permission_id FK→perms
location_id FK→locations

refresh_tokens           locations
────────────────────     ────────────────────
id PK                    id PK
token (UUID, unique)     name
expires_at               city
user_id FK→users         country
                         latitude, longitude
                         active, created_on

turrets                  turret_disconnect    turret_login_logout
────────────────────     ─────────────────── ────────────────────
id PK                    id PK               id PK
name                     turret_name         turret_name
ip_address               call_id             login_time
port                     line_no             logout_time
latitude, longitude      party_number        login_state
active                   disconnect_time     logout_state
call_state (enum)        reconnect_time      session_duration
total_lines              reason              session_duration_sec
description              created_on          status
created_on, updated_on   turret_id FK        created_on
location_id FK                               user_id FK
                                             turret_id FK

ip_phones                ip_phone_audit      ip_phone_disconnect
────────────────────     ──────────────────  ─────────────────────
id PK                    id PK               id PK
name                     device_identifier   device_identifier
ip_address               call_id             ip_phone_name
extension                party_number        call_id
model                    state               party_number
active, status           call_disconnect_    reson  ← (typo kept)
created_on, updated_on   date_time           disconnect_time
location_id FK           event_type          reconnect_time
                         details             created_on
                         created_on          ip_phone_id FK
                         ip_phone_id FK

call_audit               host_ip_configs     crm_deals
────────────────────     ────────────────    ────────────────────
id PK                    id PK               id PK
call_id                  host_name           title
turret_name              ip_address          value
line_name                port                stage
party_number             config_type         company
party_name               active              contact_name
contact_name             description         created_on
system_name              created_on
call_direction           updated_on
call_state
start_time, end_time
call_duration
created_on
turret_id FK
```

---

### API Reference

All endpoints require `Authorization: Bearer <access_token>` except `/auth/login` and `/auth/refresh`.

#### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/login` | Login → access token + refresh token + user |
| POST | `/auth/refresh` | Exchange refresh token → new access token |
| POST | `/auth/logout` | Invalidate refresh token |

**Login request:**
```json
{ "username": "admin", "password": "admin123" }
```

**Login response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "550e8400-e29b-41d4-a716-446655440000",
  "token_type": "Bearer",
  "expires_in": 3600,
  "refresh_expires_in": 604800,
  "user": {
    "id": 1,
    "username": "admin",
    "name": "System Administrator",
    "permissions": ["/dashboard", "/analytics", "/devices", "..."],
    "roles": ["ROLE_ADMIN"],
    "roleIds": [1],
    "roleName": ["ROLE_ADMIN"]
  }
}
```

#### Turrets

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/turrets` | List all active turrets (transformed format) |
| GET | `/turrets/active` | Active turrets for dashboard |
| GET | `/turrets/active/by-coordinates?lat=&lon=&radiusKm=` | Turrets within radius |
| GET | `/turrets/turretName/:name` | Turret by name (profile page format) |
| GET | `/turrets/:id` | Turret by ID |
| POST | `/turrets` | Create turret |
| POST | `/turrets/upload` | CSV bulk upload (multipart/form-data, field `file`) |
| PUT | `/turrets/:id` | Update turret (accepts frontend field aliases) |
| DELETE | `/turrets/:id` | Soft delete (sets `active = false`) |

**Turret response format:**
```json
{
  "id": 1,
  "turretId": "Turret-Alpha",
  "turretName": "Turret-Alpha",
  "name": "Turret-Alpha",
  "ip": "192.168.1.10",
  "notificationIP": "192.168.1.10",
  "port": 5060,
  "subscribePort": 5061,
  "profileName": "Profile-Turret-Alpha",
  "noOfChannel": 4,
  "isActive": true,
  "callState": "Idle",
  "officeLocation": "Floor 1 - HQ",
  "latitude": "28.6139000",
  "longitude": "77.2090000",
  "channels": []
}
```

**CSV upload format:**
```csv
name,ip_address,port,latitude,longitude,total_lines,description,location_id
Turret-G,192.168.1.20,5060,28.6139,77.2090,4,Floor 7,1
```

#### Users

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/users?search=` | List users (optional search by name/username) |
| GET | `/users/username/:username` | User profile (createdOn as `number[]` array) |
| GET | `/users/:id` | User by ID |
| POST | `/users` | Create user |
| PUT | `/users/:id` | Update user |
| DELETE | `/users/:id` | Soft delete |

**Profile response (`/users/username/:username`):**
```json
{
  "id": 1,
  "name": "System Administrator",
  "username": "admin",
  "phoneNo": "9800000001",
  "turretName": "Turret-Alpha",
  "gender": "Male",
  "locationId": null,
  "createdOn": [2026, 4, 18, 10, 0, 0],
  "roleIds": [1],
  "roleName": ["ROLE_ADMIN"],
  "active": true
}
```

#### Reports

| Method | Endpoint | Query Params | Description |
|--------|----------|-------------|-------------|
| GET | `/audit/filter` | `page`, `size`, `startDate`, `endDate`, `turretName`, `lineName`, `partyNumber`, `callState` | Call audit — server-side paginated |
| GET | `/turret-login-logout/sessions` | `startDate`, `endDate`, `page`, `size` | Login/logout sessions — wrapped response |
| GET | `/ipPhoneAdit/getAllData` | — | All IP phone audit records |
| GET | `/ipPhoneDisconnect/getAllData` | — | All IP phone disconnect records |
| GET | `/turretDisconnect/getAllData` | — | All turret disconnect records |

**Call audit response (Spring-style pagination):**
```json
{
  "content": [
    {
      "callId": "call-1713430000-0",
      "turretName": "Turret-Alpha",
      "lineName": "L1",
      "partyNumber": "9801234567",
      "partyName": "Party 4567",
      "contactName": "Contact 1",
      "systemName": "SIP-System-A",
      "callDirection": "INCOMING",
      "callState": "Completed",
      "startTime": "2026-04-18T09:00:00.000Z",
      "endTime": "2026-04-18T09:04:30.000Z",
      "callDuration": 270
    }
  ],
  "totalElements": 60,
  "totalPages": 6,
  "page": 0,
  "size": 10
}
```

**Login/logout sessions response:**
```json
{
  "success": true,
  "message": "Sessions fetched successfully",
  "data": {
    "content": [
      {
        "id": 1,
        "turretName": "Turret-Alpha",
        "loginTime": [2026, 4, 18, 10, 30, 0],
        "logoutTime": [2026, 4, 18, 11, 15, 30],
        "loginState": "Login",
        "logoutState": "Logout",
        "sessionDuration": "45m 30s",
        "status": "Completed"
      }
    ],
    "currentPage": 0,
    "totalPages": 4,
    "totalItems": 40,
    "pageSize": 10,
    "hasNext": true,
    "hasPrevious": false
  }
}
```

> `loginTime` / `logoutTime` use Java-style `number[]`: `[year, month, day, hour, minute, second]`

#### Other Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST/PUT/DELETE | `/roles` | Role CRUD |
| GET/POST/DELETE | `/role-permissions` | Role-permission assignment |
| GET/POST/PUT/DELETE | `/permissions` | Permission CRUD |
| GET/POST/PUT/DELETE | `/location` | Location CRUD |
| GET/POST/PUT/DELETE | `/ipPhones` | IP phone CRUD |
| GET/POST/PUT/DELETE | `/host-ip-configs` | Host config CRUD |
| GET | `/host-ip-configs/getAll` | All host configs |
| GET | `/host-ip-configs/ip?ip=` | Config by IP address |
| GET | `/dashboard/summary` | Dashboard summary statistics |
| GET/POST/PUT/DELETE | `/crm` | CRM deal CRUD |

---

### WebSocket Protocol

**Endpoint:** `ws://localhost:8083/ws/websocket`

The backend implements a native STOMP server using the `ws` npm package (not SockJS). The frontend connects using `@stomp/stompjs` with `brokerURL` (native WebSocket mode).

#### Topics

| Destination | Direction | Frequency | Description |
|-------------|-----------|-----------|-------------|
| `/topic/turret-events` | Server → Client | Every 3s | Per-line call state changes |
| `/topic/disconnect-warning` | Server → Client | ~45s (30% chance) | Network interruption warnings |
| `/queue/turret-connections` | Server → Client | On subscribe + disconnect events | Turret CONNECTED/DISCONNECTED |
| `/topic/crm-deals` | Server → Client | Periodic | CRM deal updates |

#### `turret-events` payload

```json
{
  "turretName": "Turret-Alpha",
  "lineNo": "L1",
  "partyNo": "9801234567",
  "deviceName": "Turret-Alpha",
  "callId": "call-1713430000-1234",
  "state": "Ringing",
  "timestamp": "2026-04-18T10:30:00.000Z",
  "conversationCount": 0,
  "callDirection": "INCOMING"
}
```

**`state` values:** `Idle` | `Ringing` | `Conversation` | `CommonHold`

#### `turret-connections` payload

```json
{
  "type": "TURRET_EVENT",
  "action": "CONNECTED",
  "turretName": "Turret-Alpha",
  "ipAddress": "192.168.1.10",
  "port": 5060,
  "notificationIp": "192.168.1.10",
  "status": "ACTIVE",
  "isActive": true,
  "noOfChannel": 4,
  "profileName": "SIP-Profile-A",
  "officeLocation": "Floor 1",
  "longitude": "77.2090",
  "latitude": "28.6139",
  "timestamp": "2026-04-18T10:30:00.000Z"
}
```

**`action` values:** `CONNECTED` | `DISCONNECTED`

#### Mock Simulator State Machine

The mock simulator (`MockSimulatorService`) runs two cron jobs:

**Every 3 seconds** — advances per-line state machine for 6 turrets × 4 lines = 24 lines:
```
Idle ──(15% each tick)──→ Ringing
Ringing ──(40% chance)──→ Conversation   (→ Idle after 4 ticks ~12s if unanswered)
Conversation ──(8% chance)──→ CommonHold  (→ Idle after 10 ticks ~30s)
CommonHold ──(20% chance)──→ Conversation (→ back after 5 ticks ~15s)
```

**Every 45 seconds** (30% probability) — simulates disconnect/reconnect:
1. Broadcasts `/topic/disconnect-warning`
2. After 5s: broadcasts DISCONNECTED event on `/queue/turret-connections`
3. After 13s total: broadcasts CONNECTED event (turret back online)

**On new subscriber to `/queue/turret-connections`** — immediately sends CONNECTED events for all 6 mock turrets so the dashboard populates instantly.

---

### Authentication Flow

```
1. POST /auth/login
   ├── validate username/password (bcrypt.compare)
   ├── generate access_token (JWT, 1h, signed with JWT_SECRET)
   ├── generate refresh_token (UUID v4, stored in refresh_tokens table, expires in 7d)
   └── return { access_token, refresh_token, token_type, expires_in, user }

2. API requests
   ├── Frontend proactively checks token expiry (ensureValidToken)
   ├── If expires within 60s → POST /auth/refresh first
   ├── Attach Bearer token to Authorization header
   └── On 401 → retry refresh once → if fails, logout

3. POST /auth/refresh
   ├── Look up refresh_token UUID in DB
   ├── Check expiry date
   ├── Generate new access_token
   └── Return { access_token, expires_in }

4. POST /auth/logout
   └── Delete refresh_token from DB

5. Token storage (localStorage)
   ├── auth_token     → access token
   ├── refresh_token  → refresh token UUID
   └── auth_user      → JSON user object
```

---

### Seeded Data

`SeedService` runs on every startup and is **idempotent** (skips existing records):

**Permissions (14):**
`/dashboard`, `/turret-location`, `/analytics`, `/devices`, `/host-config`, `/user-management`, `/profile`, `/alerts`, `/settings`, `/reports/call-audit`, `/reports/login-logout-audit`, `/reports/ip-phone-audit`, `/reports/ip-phone-disconnect`, `/reports/turret-disconnect`

**Roles:**
- `ROLE_ADMIN` — all 14 permissions
- `ROLE_USER` — `/dashboard`, `/turret-location`, `/profile` only

**Users:**

| Username | Password | Role | Assigned Turret |
|----------|----------|------|----------------|
| `admin` | `admin123` | ROLE_ADMIN | Turret-Alpha |
| `john.doe` | `password123` | ROLE_USER | Turret-Beta |
| `jane.smith` | `password123` | ROLE_USER | Turret-Charlie |
| `operator1` | `password123` | ROLE_USER | Turret-Delta |
| `supervisor` | `password123` | ROLE_ADMIN | Turret-Echo |

**Locations (8):** Floor 1–6 HQ, Data Center, Remote Office (all with Delhi coordinates)

**Mock Turrets (6):** Seeded by `MockSimulatorService` on bootstrap:
- Turret-Alpha (`192.168.1.10`) through Turret-Foxtrot (`192.168.1.15`), 4 lines each

**IP Phones (8):** Cisco 8845 × 2, Polycom VVX500 × 2, Yealink T46S × 2, Cisco 7945 × 2

**Host Configs (5):** Primary SIP, Secondary SIP, STUN, Media Gateway, Recording Server

**Report sample data:**
| Table | Records |
|-------|---------|
| call_audit | 60 records (last 12 hours, every 12 min) |
| turret_login_logout | 40 sessions (last 20 hours, every 30 min) |
| ip_phone_audit | 40 records |
| ip_phone_disconnect | 30 records |
| turret_disconnect | 30 records |

---

## Frontend

### Frontend Setup & Configuration

```bash
cd frontend
npm install
npm run dev        # → http://localhost:8080/myapp/
npm run build      # → dist/ (production)
npm run preview    # preview production build
npm run lint       # ESLint
```

**API URL configuration** — `frontend/src/lib/api.ts`:
```typescript
export const API_BASE_URL = "http://localhost:8083";
export const WS_BROKER_URL = "ws://localhost:8083/ws/websocket";
```
Change these to your production server IP/hostname.

**Vite configuration:**
- Base path: `/myapp/`
- Dev server port: `8080`
- Path alias: `@` → `./src`
- Custom Range headers for PMTiles tile loading

---

### Pages & Routes

All authenticated routes are served under `/myapp/`. Every route is lazy-loaded (`React.lazy`) and protected by `AuthGuard` + `ProtectedRoute` which checks `hasPermission(path)`.

| Route | Component | Required Permission |
|-------|-----------|-------------------|
| `/` | `Login.tsx` | None |
| `/dashboard` | `TurretDashboard.tsx` | `/dashboard` |
| `/turret-location` | `TurretLocation.tsx` | `/turret-location` |
| `/analytics` | `Analytics.tsx` | `/analytics` |
| `/devices` | `DeviceManagement.tsx` | `/devices` |
| `/host-config` | `HostConfigManagement.tsx` | `/host-config` |
| `/user-management` | `UserManagement.tsx` | `/user-management` |
| `/profile` | `Profile.tsx` | `/profile` |
| `/alerts` | CRM Dashboard | `/alerts` |
| `/settings` | Settings | `/settings` |
| `/reports/call-audit` | `AuditReport.tsx` | `/reports/call-audit` |
| `/reports/login-logout-audit` | `LoginLogoutAuditReport.tsx` | `/reports/login-logout-audit` |
| `/reports/ip-phone-audit` | `IPPhoneAuditReport.tsx` | `/reports/ip-phone-audit` |
| `/reports/ip-phone-disconnect` | `IPPhoneDisconnectReport.tsx` | `/reports/ip-phone-disconnect` |
| `/reports/turret-disconnect` | `TurretDisconnectReport.tsx` | `/reports/turret-disconnect` |

The sidebar navigation automatically hides menu items the current user lacks permission for.

---

### Real-Time Features

#### Dashboard (`/dashboard`)

Full STOMP WebSocket client:

| Subscription | Behavior |
|-------------|---------|
| `/topic/turret-events` | Updates per-line state map, plays ringing audio on INCOMING, sorts turret cards by activity |
| `/topic/disconnect-warning` | Shows warning modal + plays hooter audio |
| `/queue/turret-connections` | Adds turret card on CONNECTED, removes on DISCONNECTED, shows disconnect details dialog |

Features:
- **Card view** — turret cards showing active lines with state badges (Ringing/Conversation/Hold)
- **Table view** — compact table with active line counts per turret
- **Audio alerts** — ringing audio for INCOMING calls, hooter for disconnects (mute toggle)
- **Auto-reconnect** — 5s delay, status indicator in header
- **Priority sort** — Ringing → Conversation → Hold → Idle

#### Turret Management (`/analytics`)

Separate STOMP connection:
- Subscribes to `/topic/turret-events`
- Computes **dominant state** per turret: Ringing > Conversation > CommonHold > Idle
- Passes `callStateMap: Map<string, string>` to `TurretTable`
- **Live State column** in the management table — animated badges that update every 3 seconds
- Row background tints amber when ringing, green when in conversation
- Live/Offline indicator in the page header controls

---

### Custom Hooks

All data hooks use **TanStack React Query** with `staleTime: 30s`, `refetchOnWindowFocus: false`. All mutations auto-invalidate related queries on success and show toast notifications on error.

| Hook | API Endpoint | Mutations |
|------|-------------|-----------|
| `useTurrets()` | `GET /turrets` | `addTurret`, `updateTurret`, `deleteTurret` |
| `useUsers(search?)` | `GET /users?search=` | `createUser`, `updateUser`, `deleteUser` |
| `useRoles(search?)` | `GET /roles?search=` | `createRole`, `updateRole`, `deleteRole` |
| `usePermissions(search?)` | `GET /permissions` | `createPermission`, `updatePermission`, `deletePermission` |
| `useRolePermissions(roleId)` | `GET /role-permissions?roleId=` | `assignPermission`, `removePermission`, `setPermissions` |
| `useDevices()` | `GET /ipPhones` | `createDevice`, `updateDevice`, `deleteDevice` |
| `useHostConfigs()` | `GET /host-ip-configs` | `createConfig`, `updateConfig`, `deleteConfig` |
| `useTopDealers()` | `GET /dashboard/summary` | — |
| `useDebounce(value, delay)` | — | 300ms debounced search input |
| `usePagination({ data })` | — | Client-side pagination (page, pageSize, handlers) |

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_USERNAME` | `root` | MySQL username |
| `DB_PASSWORD` | *(empty)* | MySQL password |
| `DB_DATABASE` | `turret_db` | Database name |
| `JWT_SECRET` | — | JWT signing secret — **must change in production** |
| `JWT_EXPIRES_IN` | `1h` | Access token lifetime |
| `JWT_REFRESH_SECRET` | — | Refresh token signing secret — **must change in production** |
| `JWT_REFRESH_EXPIRES_IN` | `7d` | Refresh token lifetime |
| `PORT` | `8083` | HTTP server port |
| `NODE_ENV` | `development` | Set to `production` to disable TypeORM auto-sync |

### Frontend (`frontend/src/lib/api.ts`)

| Constant | Default | Description |
|----------|---------|-------------|
| `API_BASE_URL` | `http://localhost:8083` | Backend REST base URL |
| `WS_BROKER_URL` | `ws://localhost:8083/ws/websocket` | WebSocket STOMP endpoint |

---

## Default Credentials

```
App URL  : http://localhost:8080/myapp/
Swagger  : http://localhost:8083/swagger

Username : admin
Password : admin123
```

Additional test accounts (all password: `password123`):
- `john.doe` — ROLE_USER
- `jane.smith` — ROLE_USER
- `operator1` — ROLE_USER
- `supervisor` — ROLE_ADMIN

> Change default passwords and set strong JWT secrets before deploying to production.

---

## Browser Support

Chrome 90+, Firefox 90+, Edge 90+, Safari 14+

---

## License

Proprietary — All rights reserved.
