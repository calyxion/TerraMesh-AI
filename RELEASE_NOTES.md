# TerraMesh AI v1.1.0

## Highlights
- **Unified Construct AI Light UI & Dark Toggle:** Warm-neutral `#ECECEC` / `#F8F8F8` palette with `#B84A14` copper accents, liquid-spring `LiquidTabs`, global `Ctrl+K` search, guided tutorial, 12h/24h clock format toggle, masked hotline numbers, and CSV / DOC / PDF exports.
- **New TerraMesh AI SVG Logo, Favicon & Launcher Icons:** Added geometric copper logo (`assets/terramesh-logo.svg`, `assets/terramesh-wordmark.svg`, `public/favicon.svg`), web PWA PNGs, and Android launcher/adaptive/round/monochrome `.webp` icons across all 5 densities.
- **Android APK (Exact Web UI Parity):** App renamed to **TerraMesh AI**, bundles the exact responsive web UI inside a hardware-accelerated Android `WebView` with edge-to-edge safe-area cutout padding, responsive mobile header and bottom-sheet map `Layers` panel, and a **floating pill bottom navigation bar with liquid-spring gliding motion**.
- **Backend, Docker & ML Retrain Fixes:** Full Docker Compose stack (PostgreSQL 16 + TimescaleDB + PostGIS on `5433`, Redis 7, Mosquitto MQTT) returning `GET /health` `200 ok`; strict CORS allowlist (no `*` with credentials); production `SECRET_KEY` guard; `OperationalError` `503` handler; `422` coordinate validation on `/api/spatial/route-proximity`; `POST /api/system/optimize`; working `POST /api/ml/retrain` via Knothe physics corpus (`synth/subsidence_sim.py`).
- **Stability Fixes:** Fixed `sw.js` cache-first bug (`terramesh-shell-v2`, network-first, dev-path bypass + localhost self-heal) causing `useState`/`useMineData` runtime errors, added Vite `dedupe: ['react', 'react-dom', 'three']`, fixed `WorkerSafetyModal.jsx` conditional hook, and fixed `OFFLINE`/`STALE` badge color in `KPICard.jsx`.

## Assets & Installation
- **`terramesh-ai-v1.1.0.apk`** — Android `arm64-v8a` APK (**debug-keystore signed** for local/demo installs). Install via `adb install -r terramesh-ai-v1.1.0.apk` or tap the file on Android (allow unknown sources).
- **`terramesh-web-dist-v1.1.0.zip`** — Compiled static web command center bundle (`apps/mineguard-core/frontend/dist`).
- **`checksums.txt`** — SHA-256 checksums for verifying downloaded assets.

## Known Issues
- Android APK is signed with `debug.keystore` and targets `arm64-v8a` only.
- Pre-built APK defaults to a local development LAN backend URL (`offline demo login` works when disconnected); rebuild with `VITE_API_BASE` for remote hosting.
- FCM push notifications remain disabled until Firebase credentials are supplied.
- CDN Three.js r148 remains in `index.html` alongside npm `three@0.186.0` for legacy `Mine3DScene.jsx`.
