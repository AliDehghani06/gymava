<div align="center">

<img src="assets/branding/gymava-hero-banner.jpg" alt="Gymava — Self-Hosted Fitness Tracking" width="760">

<br>

**A self-hosted fitness, workout, and biometric tracker you completely own.**

Plan mesocycles in folders, run guided workouts with automatic progressive overload,<br>
track body composition, recovery readiness, nutrition, and native background steps —<br>
offline on Android or self-hosted behind your own WebAuthn passkeys.

<br>

[![GitHub stars](https://img.shields.io/github/stars/AliDehghani06/gymava?style=for-the-badge&logo=github&logoColor=white&color=24292f)](https://github.com/AliDehghani06/gymava/stargazers)
[![Release](https://img.shields.io/github/v/release/AliDehghani06/gymava?style=flat-square&color=a3e635)](https://github.com/AliDehghani06/gymava/releases)
[![Tests](https://img.shields.io/github/actions/workflow/status/AliDehghani06/gymava/test.yml?branch=main&label=tests&style=flat-square)](https://github.com/AliDehghani06/gymava/actions/workflows/test.yml)
[![Docker](https://img.shields.io/github/actions/workflow/status/AliDehghani06/gymava/docker.yml?branch=main&label=docker&style=flat-square)](https://github.com/AliDehghani06/gymava/actions/workflows/docker.yml)
[![License: AGPL v3](https://img.shields.io/badge/license-AGPL--3.0-a3e635?style=flat-square)](LICENSE)

[Quick Start](#quick-start) ·
[What Gymava Adds](#what-gymava-adds) ·
[Features](#features) ·
[Android APK](#phone-app) ·
[Self-Hosting](docs/SELF_HOSTING.md) ·
[Changelog](CHANGELOG.md) ·
[Roadmap](ROADMAP.md)

</div>

---

<table align="center">
<tr>
<td align="center"><img src="assets/screenshots/home.png" alt="Gymava home dashboard" width="160"><br><sub><b>Home</b><br>today, metrics &amp; weight</sub></td>
<td align="center"><img src="assets/screenshots/plan.png" alt="Weekly plan and routines" width="160"><br><sub><b>Plan &amp; Routines</b><br>folders &amp; schedule</sub></td>
<td align="center"><img src="assets/screenshots/workout.png" alt="Guided workout session" width="160"><br><sub><b>Guided Workout</b><br>demos &amp; plate math</sub></td>
<td align="center"><img src="assets/screenshots/stats.png" alt="Stats, activity heatmap and muscle map" width="160"><br><sub><b>Stats &amp; Balance</b><br>heatmap &amp; recovery</sub></td>
<td align="center"><img src="assets/screenshots/library.png" alt="Exercise library" width="160"><br><sub><b>1,324 Exercises</b><br>muscle &amp; gear filters</sub></td>
</tr>
</table>

## Why Gymava

Most training apps lock your history behind closed clouds, push recurring subscriptions, or disappear when a service shuts down. **Gymava** runs on hardware you control, keeps every workout, biometric measurement, and photo in plain files on your server or phone, and requires zero accounts on third-party servers.

- **Zero subscriptions, zero ads, zero telemetry** — free software licensed under **GNU AGPL v3.0**.
- **Two first-class modes** — run as a **self-hosted multi-device web app / PWA** with Docker Compose, or install the **standalone Android APK** offline with zero server required.
- **Built on strong foundations** — derived from [**openGym**](https://github.com/DuarteSantos8/openGym) and substantially extended (`v1.4.0`–`v1.8.3`) with routine folders and archiving, date-range backups, multi-location equipment profiles, full biometric & lifestyle tracking, native background pedometry, Solar Hijri (Shamsi / جلالی) calendar support, and complete Persian RTL localization.

Want to explore the interface in guest mode with 12 weeks of sample history first?

```bash
cd frontend && npm install && VITE_DEMO=1 npm run dev
```

---

## What Gymava Adds

Beyond the core [**openGym**](https://github.com/DuarteSantos8/openGym) foundation, Gymava (`v1.3.10`–`v1.8.3`) adds a complete training ecosystem built for long-term progression, bilingual lifters, and standalone mobile reliability:

| Area | Highlights Added in Gymava |
|---|---|
| **Routine Folders & Archiving** | Organize multi-month blocks into custom folders (*Month 1*, *Hypertrophy*, etc.), archive finished routines or entire folders out of the active workspace, and restore them anytime with one tap — **100% of logged sessions, PRs, fatigue, and analytics remain intact** across local storage and server sync. |
| **Date-Range Filtered Backup** | Export either a specific training block (**Past 30 days**, **3 months**, **6 months**, **1 year**, or **Custom range**) or full history with a live preview of included workouts, weigh-ins, and step days. Outputs lightweight **`.json`** or complete media **`.zip`** archives containing referenced routines and custom exercises. |
| **Native Background Pedometer** | Samsung/Google Health-style Android step counter built on `Sensor.TYPE_STEP_COUNTER` (hardware FIFO batching) + `TYPE_STEP_DETECTOR` fallback, exact midnight rollover (`AlarmManager`), 3-hour self-healing watchdog, reboot recovery, multi-day backfill across unopened days, and isolated `stepManual` preservation. |
| **Multi-Location Gym Equipment** | Register unlimited training locations (*Commercial Gym*, *Home Gym*, *Park*, *Travel*) across 28 visual machine/equipment categories with live accessible exercise coverage, a top location-switcher bar in Exercise Library & Routine Builder, and equipment-constrained AI Coach planning. |
| **Holistic Health & Readiness** | Daily **Readiness Score (0–100%)** combining Sleep duration/quality and **Resting Heart Rate (RHR)** deviation, **Macronutrients & Calories** (Protein/Carbs/Fats + 7-day trend), **US Navy Body Fat %**, **Lean Body Mass**, body circumferences, hydration tracking, daily supplement/habit streaks, and configurable nightly review reminders. |
| **Solar Hijri & Persian RTL** | Native Gregorian and astronomical **Solar Hijri (Shamsi / تقویم شمسی)** calendar toggle with Saturday week-start, preloaded `Vazirmatn` font with zeroed RTL letter-spacing, full **1,324-exercise Persian catalog** with bilingual search, and retroactive logging for any past date. |
| **AI Coach Privacy & Controls** | Prioritized 3-tier `CoachRequestSheet` with per-category transmission toggles (*Training*, *Bodyweight*, *Measurements*, *Limitations*, *Notes*, etc.), empty-section guards, rolling-window hiatus anchoring in [`api/coach/core/payload.js`](api/coach/core/payload.js), and preserved `why`/`notes`/`summary` metadata on imported plans. |

---

## Features

### Planning & Exercise Library
- **1,324+ Exercises with Animated Demos:** Searchable by keyword or interactive front/back body diagram, plus filtering by equipment available at your current gym location.
- **Starter Splits & Mesocycle Folders:** Built-in *Push/Pull/Legs*, *Upper/Lower*, *Full Body*, and *5×5* templates alongside custom routine folders and archive management.
- **Flexible Weekly Scheduling:** Assign single or stacked routines per weekday, reschedule individual days via overrides without altering your base split, and choose Monday, Sunday, or Saturday as the start of the week.
- **Advanced Set Types & Custom Exercises:** Native support for **supersets**, **warm-up sets**, **drop sets**, **rest-pause**, **timed holds/carries**, and **cardio** (distance, duration, speed). Add custom exercises with your own photos, GIFs, or short clips (EXIF/GPS metadata stripped client-side before upload).

### Guided Training & Progression Engine
- **Auto-Filled Sessions:** Today's scheduled workout loads targets from your last session, tracks PRs live, runs a per-exercise rest timer, keeps the screen awake, and supports loud-gym screen flashes + notification-shade timer controls.
- **Rule-Based Progressive Overload:** Configure **Linear**, **Greyskull LP**, **Double Progression**, or **Time Progression** per routine or per exercise. Each weight/rep target shows why it was prescribed, never bumps load on missed reps, and schedules an estimated-1RM-targeted deload on stalls.
- **Equipment & Ergonomic Details:** Plate calculator for barbell, EZ bar, trap bar, and Smith machine using only the plates you own; colour-coded **RIR / RPE** effort rating with plain-language cues; per-side weight/rep logging (`L / R`) for unilateral lifts; dip-belt / bodyweight handling; Card, List, and Compact workout views.

### Progress, Analytics & Recovery
- **Muscle Balance & Fatigue Diagrams:** Front-and-back body heatmaps in three modes: **volume distribution**, **acute recovery status**, and **neglected muscles**.
- **Strength & Activity Metrics:** Per-exercise estimated 1RM curves, **Structural Balance** ratios (*Poliquin*, *Thibaudeau*, *ATG*), 12-month activity heatmap, body-weight chart against target goal, and biometric/lifestyle dashboards.
- **Post-Hoc Accuracy:** Log forgotten paper workouts on past dates, adjust completed sessions retroactively, or move dates cleanly — records, stats, and progression re-read automatically.

### Accounts, Sync & Data Ownership
- **Passkeys First (WebAuthn):** Sign in with Face ID, Touch ID, fingerprint, or hardware keys with per-profile isolation. Optional password sign-in (`PASSWORD_LOGIN=1`), invite-only registration (`INVITE_ONLY=1`), admin dashboard (`ADMIN_UIDS`), and audit logging (`audit.log`) are configurable per instance.
- **Device Pairing & Conflict-Free Sync:** Pair another device with a 10-minute one-time code or QR scan. Offline edits queue safely and merge via revision checks (`409` merge resolution) rather than clobbering parallel sessions.
- **Imports, Sharing & Backups:** Import history from **FitNotes** (Android & iOS 2), **Strong**, **Hevy** (CSV or API), and **Apple Health** weight exports. Share standalone plans, print routines to PDF, or export full/date-filtered JSON and media ZIP backups.
- **17 Languages:** Complete UI localization across English, Persian (`fa`, RTL), Arabic (`ar`, RTL), German, Spanish, French, Hindi, Hungarian, Italian, Korean, Polish, Portuguese (`pt` & `pt-BR`), Russian, Thai, Turkish, and Ukrainian.

### Optional AI Integrations *(Off by Default)*
- **AI Coach ([`docs/AI_COACH.md`](docs/AI_COACH.md)):** Generates tailored weekly plans and reviews logged training blocks using **Anthropic**, **OpenAI**, **Google Gemini**, or any **OpenAI-compatible / Ollama** endpoint — every change requires explicit user approval.
- **Local Read-Only MCP Server ([`mcp/README.md`](mcp/README.md)):** Connects Claude Desktop, Cursor, Cline, or other MCP clients locally to your `./data` directory to answer questions using the exact same `frontend/src/lib/` calculations as the UI.

---

## Quick Start

> [!NOTE]
> `docker compose up -d --build` builds both `api` and `web` images directly from source with zero host Node dependency. Tagged releases also publish multi-arch (`linux/amd64`, `linux/arm64`) images to `ghcr.io/alidehghani06/gymava-{api,web}` (`docker compose pull && docker compose up -d`).

Requires [Docker](https://docs.docker.com/get-docker/) with Docker Compose v2:

```bash
git clone https://github.com/AliDehghani06/gymava.git
cd gymava
cp .env.example .env
docker compose up -d --build
```

Open **<http://localhost:8080>** and tap **Create profile**. On the very first startup, the one-shot `media` container fetches exercise demonstrations (~140 MB) into the shared Docker volume.

For phone access with WebAuthn passkeys over HTTPS, set `RP_ID` and `ORIGIN` in `.env` and place a reverse proxy in front. See:
- [Self-Hosting Guide](docs/SELF_HOSTING.md) *(Cloudflare Tunnel, Caddy, Traefik, nginx, backups & troubleshooting)*
- [HTTPS on a Home LAN](docs/SELF_HOSTING_HTTPS.md)
- [Kubernetes Deployment](docs/SELF_HOSTING_KUBERNETES.md)

<details>
<summary><b>Environment Configuration Reference</b> (all options documented in <a href=".env.example"><code>.env.example</code></a>)</summary>

| Variable | Purpose | Default |
|---|---|---|
| `RP_ID` | Bare hostname WebAuthn passkeys are bound to | `localhost` |
| `ORIGIN` | Full external URL (passkeys require `https://` outside `localhost`) | `http://localhost:8080` |
| `RP_NAME` | App name shown in passkey prompts | `Gymava` |
| `WEB_PORT` | Host port exposed by the `web` nginx container | `8080` |
| `NGINX_PORT` | Internal listening port inside the `web` container | `80` |
| `BACKEND` | Compose service / host name proxied at `/api` | `api` |
| `PORT` | Internal port listened on by `api` and targeted by `web` | `3000` |
| `RESOLVER` | DNS resolver for nginx upstream lookups (`10.96.0.10` typical on K8s) | `127.0.0.11` |
| `BASE_PATH` | Subpath prefix when proxy preserves it (e.g., `/gym`) | *(empty)* |
| `SESSION_DAYS` | Browser cookie and paired device token lifetime in days | `90` |
| `ADMIN_UIDS` | Comma-separated user IDs granted Admin dashboard access | *(none)* |
| `INVITE_ONLY` | Require admin-generated invite code for new accounts (`1`/`0`) | `0` |
| `ALLOW_GUEST` | Allow "Continue without account" guest mode (`1`/`0`) | `1` |
| `PASSWORD_LOGIN` | Enable username/email + password alongside passkeys (`1`/`0`) | `0` |
| `DEFAULT_LANG` | Initial locale tag for login & new profiles (e.g. `fa`, `de`) | *(browser)* |
| `TRUST_PROXY` | Read client IP headers from bundled nginx proxy (`1`/`0`) | `1` |
| `AUDIT_LOG` | Enable JSONL security audit trail in `./data/audit.log` (`1`/`0`) | `1` |
| `AUDIT_MAX` / `AUDIT_DAYS` | Audit event cap and retention period | `5000` / `90` |
| `AUDIT_IP` | Audit IP granularity: `off`, `net` (/24 & /48), or `full` | `off` |
| `VAPID_SUBJECT` | Contact URI for Web Push notifications | `ORIGIN` |
| `API_TARGET` | API Docker stage: `default` (slim) or `coach` (AI runtime included) | `default` |
| `COACH_DISABLED` | Disable AI Coach routes instance-wide (`1`/`0`) | `0` |
| `MEDIA_UPLOADS` | Enable custom photo/GIF/video uploads (`1`/`0`) | `1` |
| `MEDIA_QUOTA_MB` | Per-user upload storage quota in MiB | `200` |

</details>

---

## Phone App

Gymava compiles cleanly with **Capacitor** into a standalone native app that requires no account and no server (while still supporting optional server pairing in Settings):

- **Android APK:** Download releases and `.sha256` checksums from [**GitHub Releases**](https://github.com/AliDehghani06/gymava/releases/latest). Settings includes a one-tap update check that verifies the SHA-256 digest before invoking the package installer, and data migrations across versions preserve all logged workouts, routines, folders, and biometrics.
- **Native Android Features:** Persistent hardware background pedometer (`StepService` + exact midnight `AlarmManager` rollover), native rest-countdown notification shade controls, and vibration/audio cues.
- **iOS:** Install the self-hosted PWA via Safari (*Share → Add to Home Screen*) or build directly onto your device using Xcode (`frontend/ios/`).

See [**`docs/MOBILE.md`**](docs/MOBILE.md) for APK verification and Android/iOS build instructions.

---

<a id="how-it-works"></a>

## Architecture

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/architecture-dark.png">
  <img src="docs/diagrams/architecture.png" alt="Gymava architecture diagram showing nginx web frontend, Node api with ./data JSON persistence, media loader, and optional AI Coach / MCP server" width="540">
</picture>
</p>

### Repository Layout

```text
gymava/
├── frontend/               # React 19 + Vite + Zustand UI, Capacitor Android/iOS shells, 17 locales
├── api/                    # Zero-framework Node.js HTTP backend, WebAuthn, Web Push, media store, AI Coach
│   └── coach/core/         # Runtime-neutral AI Coach payload, schema, prompt, and provider adapters
├── web/                    # Multi-stage nginx Dockerfile & security-hardened reverse proxy template
├── mcp/                    # Local read-only Model Context Protocol server sharing frontend/src/lib math
├── scripts/                # OpenAPI HTML doc generator, locale & exercise dataset build tools
├── docs/                   # Self-hosting, HTTPS, Kubernetes, AI Coach, Mobile, Data Imports, FAQ & dev specs
├── kubernetes/             # Sample Kubernetes deployment manifests
└── docker-compose.yml      # Full self-hosting stack (web + api + one-shot exercise media fetcher)
```

### How Conflict-Free Sync Works

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/sync-dark.png">
  <img src="docs/diagrams/sync.png" alt="Optimistic revision-based sync flow with 409 merge handling" width="560">
</picture>
</p>

Each profile document carries an incrementing server revision (`rev`). Clients include `baseRev` on `PUT /api/data`; if another device synced in between, the server returns `409 Conflict` with the latest state, allowing the client to perform a non-destructive deep merge (workouts, routines, folders, measurements, step logs) before retrying. Offline changes never get discarded when disconnected.

### Data Directory Layout (`./data`)

| Path | Contents |
|---|---|
| `db.json` | User profiles, WebAuthn public keys, push subscriptions, invite codes |
| `state-<uid>.json` | Complete per-user routines, folders, workouts, weight, measurements & settings |
| `uploads/<uid>/` | Content-addressed (`SHA-256`) custom exercise/workout media |
| `audit.log` | Activity audit trail (IPs omitted by default unless `AUDIT_IP` is enabled) |
| `secret` & `vapid.json` | Auto-generated HMAC session signing key and Web Push VAPID keys |

HTTP routes are fully specified in OpenAPI 3.1 at [`api/openapi.yaml`](api/openapi.yaml) and rendered statically at [`website/api.html`](website/api.html).

---

## Development & Testing

All test suites run fast locally with Node.js 22+:

```bash
# 1. Frontend: locale key parity (17 languages), unit/UI tests, fatigue math probe & production build
cd frontend && npm install
node scripts/check-locales.mjs
npm test -- --run
npm run test:fatigue-probe
npm run build

# 2. Backend API: plain-Node core check & server/coach integration suite
cd ../api && npm install
node scripts/check-core-loadable.mjs
npm test

# 3. MCP Server: bare-Node import check & tool suite
cd ../mcp && npm install
npm run check:node-loadable
npm test
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md) before opening pull requests or reporting vulnerabilities.

---

## Documentation

Full index at [`docs/README.md`](docs/README.md):

| Topic | Guide |
|---|---|
| Quick answers & data privacy | [FAQ](docs/FAQ.md) |
| Docker Compose, reverse proxies & backups | [Self-Hosting Guide](docs/SELF_HOSTING.md) |
| Valid HTTPS on a home network | [Self-Hosting HTTPS](docs/SELF_HOSTING_HTTPS.md) |
| Running on Kubernetes | [Kubernetes Guide](docs/SELF_HOSTING_KUBERNETES.md) |
| Android APK & iOS setup | [Mobile Guide](docs/MOBILE.md) |
| FitNotes, Strong, Hevy & Apple Health migration | [Data Imports](docs/DATA_IMPORTS.md) |
| AI Coach setup, providers & privacy | [AI Coach Guide](docs/AI_COACH.md) |
| Local LLM read-only bridge | [MCP Server Guide](mcp/README.md) |
| HTTP endpoints & OpenAPI spec | [API Docs](docs/API.md) |
| Security architecture & vulnerability reporting | [SECURITY.md](SECURITY.md) |

---

## License & Attribution

**Gymava's codebase** is free software licensed under the [**GNU Affero General Public License v3.0**](LICENSE) (`AGPL-3.0-or-later`):

- **Upstream Foundation:** Derived from [**openGym**](https://github.com/DuarteSantos8/openGym) (`Copyright (C) 2026 Duarte Santos`), licensed under GNU AGPL v3.0.
- **Gymava Modifications & Extensions:** `Copyright (C) 2026 Ali Dehghani` ([`AliDehghani06/gymava`](https://github.com/AliDehghani06/gymava)), licensed under GNU AGPL v3.0 (`v1.3.10` / `v1.4.0` onward).
- You are free to run, inspect, modify, and self-host Gymava; any modified distribution or network service must keep upstream copyright notices intact and provide complete corresponding source code under AGPL-3.0.

> [!IMPORTANT]
> **Third-party exercise media is NOT covered by AGPL-3.0 or MIT.** Exercise metadata and text come from [ExerciseDB v1](https://exercisedb.dev/) via [hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset) (MIT). The exercise images and animated GIFs are fetched at runtime on first start and are not redistributed inside this repository (attributed by the dataset to [Gym visual](https://gymvisual.com/) and claimed by [ExerciseDB/AscendAPI](https://exercisedb.io/faq)). Clear rights with the rights holder before reusing that media separately.

Full third-party licenses and notices are listed in [NOTICE.md](NOTICE.md).

---

<div align="center">

If Gymava helps your training, consider starring the repository!

[Issues](https://github.com/AliDehghani06/gymava/issues) ·
[Discussions](https://github.com/AliDehghani06/gymava/discussions) ·
[Changelog](CHANGELOG.md)

</div>
