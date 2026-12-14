# EMP — Enterprise Management Platform

Integrated enterprise SaaS spanning HR, CRM, PRM, ERP, Service Desk, EPM, and projects. UI follows [`design.md`](./design.md) (SAP Analytics / Fiori Horizon). Backend target stack is FastAPI per [`docs/PRD.md`](./docs/PRD.md).

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 · Vite · TypeScript · Tailwind · shadcn/ui · React Query · React Router · Lucide · Recharts · Vitest |
| Backend | FastAPI · SQLAlchemy 2 async · Pydantic · Postgres · Redis/Celery · MinIO ([`backend/`](./backend/)) |

## Frontend quick start

```bash
npm install
npm run dev
```

Public landing: `/` · App (after login): `/app`

### Demo login

Password for **all** demo accounts: `password`

Use the **Demo accounts** list on `/login`, ShellBar **Switch demo user**, and ShellBar **Organization** switcher.

| Email | Role |
|-------|------|
| `board@norf.example` | Board Member |
| `ceo@norf.example` | CEO / Executive |
| `hod.eng@norf.example` | Head of Engineering |
| `hod.sales@norf.example` | Head of Sales |
| `finance@norf.example` | Finance Officer |
| `hr@norf.example` | HR Officer |
| `procurement@norf.example` | Procurement Officer |
| `warehouse@norf.example` | Warehouse / Manufacturing |
| `sales@norf.example` | Sales / Customer Service |
| `crm@norf.example` | CRM / PRM / Project member |
| `employee@norf.example` | Regular Employee |
| `admin@norf.example` | System Administrator |
| `auditor@norf.example` | Employee + HR permission overrides |

## Backend quick start (Phase 0 scaffold)

```bash
cd backend
docker compose up --build
```

- Docs: http://localhost:8000/docs  
- Health: http://localhost:8000/health  

Details: [`backend/README.md`](./backend/README.md)

## Security disclaimer

**UI permission checks and module flags are prototype-only.** Production FastAPI must independently enforce every permission, module entitlement, and record-level scope. See [`docs/SERVER_ENFORCEMENT.md`](./docs/SERVER_ENFORCEMENT.md).

## Scripts (frontend)

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server |
| `npm run build` | Typecheck + production build |
| `npm test` | Vitest |
| `npm run preview` | Preview production build |

## Architecture

- `src/access` — permissions, roles, modules, evaluate, gates
- `src/api` — React Query functions (swap layer for FastAPI)
- `src/mocks` — org hierarchy, users, leave, commercial, modules, branding
- `backend/` — FastAPI scaffold (Phase 0)
- `docs/` — PRD, design, module model, server enforcement
