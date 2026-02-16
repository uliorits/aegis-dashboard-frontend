# aegis-dashboard-frontend

Production-clean React dashboard for `aegis-dashboard-backend`.

- React + TypeScript (Vite)
- Tailwind CSS
- Recharts
- Realtime via SSE (`/api/stream`)
- REST integration for agents/events/jobs and backup/restore actions

## Requirements

- Node.js 18+
- npm
- Running backend (`aegis-dashboard-backend`) on Kali Linux

## Setup

```bash
npm install
cp .env.example .env
```

Default `.env`:

```env
VITE_API_BASE=http://localhost:3000
```

If backend is on another host/port, change `VITE_API_BASE`.

## Run

```bash
npm run dev
```

Vite default URL is `http://localhost:5173`.

## Build

```bash
npm run build
npm run preview
```

## Phase 1 Admin Token Handling

Open **Settings** in the dashboard top bar:

- Paste `AEGIS_ADMIN_TOKEN`
- Save once
- Token is stored locally in browser `localStorage` key: `AEGIS_ADMIN_TOKEN`
- Alias saves and backup/restore actions automatically send `X-Aegis-Admin`

If token is missing, the UI shows inline action errors.

## Backend API Wiring

The frontend consumes:

- `GET /api/stream` (SSE)
- `GET /api/agents`
- `GET /api/events?limit=...`
- `GET /api/agents/:agentKey/events?limit=...`
- `PATCH /api/agents/:agentKey/alias` (admin header)
- `POST /api/actions/backup` (admin header)
- `POST /api/actions/restore` (admin header)
- `GET /api/jobs?limit=...`
- `GET /api/jobs/:jobId`

## Quick End-to-End Test

1) Start backend.

2) Send sample telemetry to backend (example from backend docs):

```bash
curl -i -X POST http://localhost:3000/api/telemetry \
  -H 'Content-Type: application/json' \
  -H 'X-Aegis-Token: your-telemetry-token' \
  -d '{"agentId":"agent-1","host":"kali-vm","verdict":"SUSPICIOUS","score":7.1,"flags":["rapid_file_changes"]}'
```

3) Open frontend and verify:

- Agent appears in table
- Alert feed updates
- SSE connection badge is connected

4) In **Settings**, set `AEGIS_ADMIN_TOKEN` then:

- Save alias inline
- Trigger backup/restore action from the Agents table
- Inspect job status/logs in `/jobs`
