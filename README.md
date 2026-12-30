<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/terramesh-wordmark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/terramesh-wordmark-light.svg" />
  <img src="assets/terramesh-wordmark-light.svg" alt="TERRAMESH AI" width="380" />
</picture>

### AI-Powered Mine Subsidence Early Warning & Safety Command Center

**Continuous multi-sensor geotechnical monitoring, 3D Digital Twin, GIS hazard mapping, and emergency evacuation platform for underground coal mines**  
*Smart India Hackathon 2026 · Problem Statement SIH26025*

[![License: MIT](https://img.shields.io/badge/License-MIT-B84A14.svg)](LICENSE)
[![Python 3.11+](https://img.shields.io/badge/Python-3.11+-3776AB.svg?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB.svg?logo=react&logoColor=black)](https://react.dev/)
[![Android APK](https://img.shields.io/badge/Android-APK-3DDC84.svg?logo=android&logoColor=white)](https://github.com/calyxion/TerraMesh-AI/releases)

</div>

---

## Overview

**TerraMesh AI** is a full-stack mine subsidence monitoring, predictive risk analysis, and emergency evacuation command center. It combines a FastAPI backend, PostgreSQL 16 (TimescaleDB + PostGIS), Redis 7, Mosquitto MQTT, XGBoost + Isolation Forest ML models, a React 19 + Three.js web command center, and an Android APK that bundles the exact responsive web UI with live backend connectivity.

---

## Features (Implemented)

- **Dual-Model AI Risk & Anomaly Engine**
  - **XGBoost risk classifier** (`xgboost_risk.joblib`) and **Isolation Forest anomaly detector** (`isolation_forest.joblib`) loaded at startup and reported under `GET /health` → `services.ml_pipeline.model_status`.
  - **Knothe physics training corpus generator** (`apps/mineguard-core/backend/synth/subsidence_sim.py`) and live retraining endpoint (`POST /api/ml/retrain`).
  - **Kalman filtering**, explainable risk attribution, and sensor health diagnostics.
- **Unified 2D / 3D Digital Mine Twin**
  - Synchronized Three.js WebGL 3D scene (`UnifiedMine3D.jsx`) and 2D floor map (`Mine2DMap.jsx`) linked via shared `mineTwinStore.js`.
  - Moving miner avatars, highlighted strata nodes (including `NODE-017`), camera presets (`ISOMETRIC`, `TOP`, `SECTION`, `TUNNELS`), historical timeline controls (`NOW`, `-6H`, `-12H`, `-24H`), and deformation simulation slider.
- **GIS Mining Command Map**
  - Leaflet map (`RiskMap.jsx`) with Satellite, Topo, Dark GIS, and Street basemaps, Esri native zoom caps, marker clustering, mobile-friendly bottom-sheet `Layers` panel (10 toggleable layers), and backend GeoJSON endpoints (`/api/spatial/engineering-layers`, `/api/spatial/zones-geojson`, `/api/spatial/route-proximity`).
- **Command Center UI & Design System**
  - Light default warm-neutral theme (`#ECECEC` canvas, `#F8F8F8` cards, `#B84A14` copper accent) with instant dark-mode toggle.
  - Liquid-spring segmented pill controls (`LiquidTabs`), global search command palette (`Ctrl+K`), guided tutorial, 12h/24h clock format setting, masked emergency hotline numbers, and unified CSV / DOC / PDF exports (`reportExport.js`, `pdf_generator.py`).
  - Mobile-responsive layout with safe-area edge-to-edge handling and a **floating pill bottom navigation bar** using liquid-spring gliding motion.
- **Alerts, Broadcasts & 3-Tier Audio Alarms**
  - Real-audio 3-tier alarm system (`alarmAudio.js` using `/sounds/warning.mp3` & `/sounds/critical.mp3`, silent `0%` default, instant silence/cancel) wired to Settings.
  - Role-gated broadcast groups CRUD (`/api/broadcasts`, `/api/broadcasts/history`) backed by PostgreSQL (with SQLite dev compatibility), audit trail logging, and WebSocket live push (`/ws/live-monitoring`).
- **Security, RBAC & Backend Hardening**
  - PBKDF2-SHA256 password hashing and HMAC-SHA256 signed session tokens (`auth.py`), with production startup refusal on default `SECRET_KEY`.
  - Backend-enforced RBAC roles (`ADMIN`, `CONTROL_ROOM_OPERATOR`, `SAFETY_OFFICER`, `ENGINEER`, `SUPERVISOR`, `VIEWER`).
  - Strict CORS origin allowlist (no wildcard `*` with credentials), coordinate range validation (`422`) on `/api/spatial/route-proximity`, structured `503` handler on database outages, and `POST /api/system/optimize` (`postgres_analyze` / `sqlite_vacuum`).
  - Optional offline demo login gated behind `VITE_ENABLE_DEMO_AUTH=true` (web) and `EXPO_PUBLIC_ENABLE_DEMO_AUTH` (mobile).
- **Android Application (`mobile/`)**
  - Bundles the exact responsive web UI (`assets/web/`) inside a hardware-accelerated Android `WebView` (`MainActivity.kt`) with safe-area cutout padding, light status/navigation bar chrome, custom **TerraMesh AI** launcher icons across all 5 densities, and live HTTP/WebSocket backend connectivity.
  - Also includes the TypeScript/React Native source modules and Jest contract tests (`mobile/src/`, `mobile/__tests__/`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python 3.11+, FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic, Uvicorn, SlowAPI, Structlog, fpdf2 |
| **ML / Physics** | XGBoost, scikit-learn (Isolation Forest), Pandas, NumPy, SciPy, Joblib |
| **Data & Messaging** | PostgreSQL 16 (`timescale/timescaledb-ha:pg16`: TimescaleDB + PostGIS), Redis 7, Eclipse Mosquitto 2 (MQTT) |
| **Web Frontend** | React 19, Vite 8, Tailwind CSS 3, Three.js / React Three Fiber, Leaflet, Recharts, i18next, Lucide React |
| **Android / Mobile** | Android SDK 36, Gradle 9.3, NDK 27, Kotlin, React Native 0.86 / Expo SDK 57, TypeScript 6 |
| **Testing & Lint** | Pytest, Vitest, Oxlint, Jest (`jest-expo`) |

---

## Prerequisites

- **Docker & Docker Compose** (PostgreSQL/PostGIS/TimescaleDB, Redis, Mosquitto)
- **Python 3.11+**
- **Bun** (or Node.js 20+ / npm)
- **JDK 17** and **Android SDK** (only needed to rebuild the Android APK)

---

## Installation & Configuration

### 1. Clone
```bash
git clone https://github.com/calyxion/TerraMesh-AI.git
cd TerraMesh-AI
```

### 2. Start Infrastructure (Docker Compose)
Ensure a root `.env` defines `POSTGRES_PASSWORD` and `SECRET_KEY`, then start the data services:
```bash
docker compose up -d postgres redis mosquitto
```
Default host loopback ports from `docker-compose.yml`:
- PostgreSQL (TimescaleDB + PostGIS): `127.0.0.1:5433`
- Redis: `127.0.0.1:6379`
- Mosquitto MQTT: `127.0.0.1:1883`

### 3. Backend Setup
```bash
cd apps/mineguard-core/backend
python -m pip install -r requirements.txt
cp .env.example .env
# Edit .env: set DATABASE_URL (port 5433 for Docker Compose), SECRET_KEY,
# REDIS_URL=redis://127.0.0.1:6379, MQTT_BROKER_HOST=127.0.0.1, MQTT_USE_TLS=false,
# and ALLOWED_ORIGINS (include http://localhost:5174 and https://appassets.androidplatform.net for APK).

python -m alembic upgrade head
python seed_spatial.py
python seed_broadcasts.py
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```
- Interactive OpenAPI docs: `http://127.0.0.1:8000/docs`
- Health probe: `http://127.0.0.1:8000/health` (returns `200` with `status: "ok"` when PostgreSQL, Redis, and MQTT are connected)

### 4. Web Frontend Setup
```bash
cd apps/mineguard-core/frontend
bun install
# Optional .env:
#   VITE_API_BASE=http://127.0.0.1:8000
#   VITE_ENABLE_DEMO_AUTH=true
bun run dev -- --host 127.0.0.1 --port 5174
```

### 5. Build Android APK
The APK bundles the compiled web UI inside `mobile/android/app/src/main/assets/web/` and connects to your backend over HTTP/WS:
```bash
cd apps/mineguard-core/frontend
VITE_API_BASE=http://<YOUR_PC_LAN_IP>:8000 VITE_ENABLE_DEMO_AUTH=true bun run build
# Copy dist/* to mobile/android/app/src/main/assets/web/

cd ../../../mobile
bun install
cd android
./gradlew assembleRelease --no-daemon   # Windows: .\gradlew.bat assembleRelease --no-daemon
```
Output APK: `mobile/android/app/build/outputs/apk/release/app-release.apk` (signed with `debug.keystore` for local/demo installation).

---

## Project Structure

```text
TerraMesh-AI/
├── assets/                          # Project SVG logo & wordmark
├── apps/mineguard-core/
│   ├── backend/                     # FastAPI API, auth/RBAC, ML pipeline, Alembic migrations, PDF reports
│   │   ├── ml/                      # XGBoost & Isolation Forest training scripts
│   │   ├── synth/                   # Knothe influence-function subsidence simulator
│   │   ├── reports/                 # Light/copper PDF report generator (fpdf2)
│   │   └── tests/                   # Pytest backend test suites
│   ├── edge/                        # Edge hardware contract & schemas
│   └── frontend/                    # React 19 + Vite web command center & Three.js Digital Twin
├── mobile/                          # Android Gradle project (bundled WebView UI + RN/TS source & tests)
├── docs/                            # Architecture, SOPs, and engineering documentation
├── infra/                           # Mosquitto, Nginx, and Postgres init configs
├── scripts/                         # Utility, parity, and audit scripts
├── docker-compose.yml               # Full local service stack
├── LICENSE                          # MIT License
└── README.md
```

---

## Testing & Verification

```bash
# Backend pytest suite (SQLite test DB)
cd apps/mineguard-core/backend
DATABASE_URL=sqlite:///./test_phase10.db ENVIRONMENT=test pytest tests/ -q

# Frontend lint, unit tests, and production build
cd apps/mineguard-core/frontend
bunx oxlint src/ --quiet
bunx vitest run
bun run build

# Mobile TypeScript check and Jest tests
cd mobile
bun run typecheck
bun run test -- --ci --runInBand
```

---

## Releases

Download pre-built artefacts from [GitHub Releases](https://github.com/calyxion/TerraMesh-AI/releases):
- `terramesh-ai-v1.1.0.apk` — Android `arm64-v8a` release APK (debug-keystore signed) bundling the exact responsive web UI and TerraMesh AI logo.
- `terramesh-web-dist-v1.1.0.zip` — Built static web command center bundle (`dist/`).
- `checksums.txt` — SHA-256 checksums for all release assets.

---

## Limitations

- **Debug signing on Android APK:** `app-release.apk` is signed with the development `debug.keystore` and targets `arm64-v8a` only. Play Store distribution requires a private release keystore.
- **LAN backend URL in APK:** The pre-built APK defaults to the local development LAN endpoint; rebuild with `VITE_API_BASE` set to your server URL for remote deployments.
- **FCM push notifications:** Firebase push delivery stays disabled until valid `firebase.json` credentials are provisioned.
- **Simulated edge telemetry:** Physical LoRa underground nodes are represented via the simulator and hardware contract until field hardware is connected.

---

## Contributing

1. Fork the repository and create a feature branch.
2. Run backend, frontend, and mobile checks listed above.
3. Never commit `.env` files, keystores, database files, or generated datasets.
4. Open a pull request describing the change and verification output.

---

## License

MIT License — see [LICENSE](LICENSE).
