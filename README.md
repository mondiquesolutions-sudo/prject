# PhaseTrack — 25-Phase Software Project Management

Full-stack project management application for tracking software delivery across 25 development phases, with a shared REST API, React web app, and React Native (Expo) mobile app for Android & iOS.

## Modules & Features

- **25 Development Phases**: Planning & initiation (Phase 01) through Maintenance & support (Phase 25).
- **Complete Task Tracking Format**: Project ID, Phase ID, Task ID, Task name, Assigned to, Priority (`Critical` / `High` / `Medium` / `Low`), Start date, Due date, Actual completion, Progress (`0–100%`), Status, Dependencies, Testing status (`Pending` / `Passed` / `Failed`), Build version, Approval status (`Pending` / `Approved` / `Rejected`), Deliverables (`Source code`, `Build`, `Documentation`), and Remarks.
- **Dashboard & Analytics**: Overall progress, phase heatmap, status & priority breakdown, upcoming/overdue tasks, and team workload.
- **CSV Export**: Export filtered tasks using the exact tracking-format columns.
- **Starter Data**: Automatically seeds sample project `PRJ-001` with 3 starter tasks per phase (75 total) on first run.

## Project Structure

```
server/   Express + SQLite (node:sqlite) REST API & seed script (port 4000)
web/      React + Vite web application
mobile/   React Native (Expo) mobile app for Android & iOS
```

## Quick Start

Requires **Node.js 22+**.

### 1. Start the API server

```bash
cd server
npm install
npm run dev
```

The API runs on `http://localhost:4000` (and serves `web/dist` automatically when built).

To reset and re-seed sample data:

```bash
cd server && npm run seed
```

Run API tests:

```bash
cd server && npm test
```

### 2. Run the Web App

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:5173` (API requests to `/api` are proxied to port `4000`).

### 3. Run the Mobile App (Android & iOS)

```bash
cd mobile
npm install
npm start
```

Scan the QR code with **Expo Go** on Android or iOS, or press `a` (Android emulator), `i` (iOS simulator), or `w` (web).
By default the mobile app connects to port `4000` on the same machine running Metro; you can also change the API server URL anytime under the **Projects** tab.
