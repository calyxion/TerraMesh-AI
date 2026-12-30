// Single shared real-time simulation & coordinate store linking Mine2DMap (2D) and UnifiedMine3D (3D)
// Follows the Construct AI siteTwinStore concept: 1 source of truth for positions, tasks, zones, and our highlighted node.

export const MINE_HALF = 210; // 420 x 420 scene units matching UnifiedMine3D terrain cutaway

export const PANELS = [
  { id: 'panel17', name: 'PANEL 17-B', label: 'Longwall Panel 17-B', sub: 'Critical · Active', x: 30, z: 15, w: 96, d: 56, color: '#dc2626', status: 'CRITICAL' },
  { id: 'panel18a', name: 'PANEL 18-A', label: 'Panel 18-A', sub: 'Warning · Seam XII', x: -85, z: -65, w: 80, d: 44, color: '#d97706', status: 'WARNING' },
  { id: 'panel18c', name: 'PANEL 18-C', label: 'Panel 18-C', sub: 'Active · Seam XIV', x: 110, z: -75, w: 72, d: 44, color: '#6366f1', status: 'ACTIVE' },
];

export const SHAFT_POS = { x: -125, z: 40 };
export const PLANT_POS = { x: -125, z: 96 };
export const SUBSIDENCE_CENTER = { x: 30, z: 15 };
export const FAULT_LINE = { x1: -22, z1: -135, x2: 175, z2: 45 };
export const MAIN_TUNNEL_PTS = [
  [-125, 40],
  [-55, 25],
  [25, 12],
  [120, 35],
];

export const STATUS_HEX = {
  CRITICAL: '#dc2626',
  DANGER: '#dc2626',
  EVACUATE: '#dc2626',
  FAILED: '#dc2626',
  SUSPECTED_FAILURE: '#dc2626',
  DEGRADED: '#ea580c',
  WARNING: '#d97706',
  CAUTION: '#d97706',
  OFFLINE: '#64748b',
  STALE: '#64748b',
  NORMAL: '#15803d',
  SAFE: '#15803d',
};

export const statusColor = (status) => STATUS_HEX[String(status || '').toUpperCase()] || '#15803d';

// Exact 1:1 coordinate mapping between 3D scene [-210..210] and 2D blueprint [900x540]
export const sceneTo2D = (sx, sz) => [450 + sx * 1.72, 270 + sz * 1.04];

export function geoToScene(lat, lng, fallbackIdx = 0, total = 1) {
  if (typeof lat === 'number' && typeof lng === 'number' && isFinite(lat) && isFinite(lng)) {
    const x = Math.max(-180, Math.min(180, (lng - 86.412) * 14000));
    const z = Math.max(-180, Math.min(180, (23.775 - lat) * 14000));
    return [x, z];
  }
  const angle = (fallbackIdx / Math.max(1, total)) * Math.PI * 2;
  const radius = 65 + (fallbackIdx % 3) * 38;
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
}

export function pickVisibleSensors(sensors = [], limit = 18) {
  const list = [...(sensors || [])];
  const rank = (s) => {
    const id = String(s?.id || '').toUpperCase();
    const st = String(s?.status || '').toUpperCase();
    if (id === 'NODE-017' || id === 'S-17') return 0;
    if (st === 'CRITICAL' || st === 'DANGER') return 1;
    if (st === 'WARNING' || st === 'CAUTION') return 2;
    return 3;
  };
  list.sort((a, b) => rank(a) - rank(b));
  return list.slice(0, limit);
}

export function getPrimaryNodeId(sensors = []) {
  const match = sensors.find((s) => ['NODE-017', 'S-17'].includes(String(s?.id || '').toUpperCase()));
  if (match) return match.id;
  const crit = sensors.find((s) => ['CRITICAL', 'DANGER'].includes(String(s?.status || '').toUpperCase()));
  return crit?.id || sensors[0]?.id || null;
}

export function isInsidePanel(x, z, panel) {
  return Math.abs(x - panel.x) <= panel.w / 2 && Math.abs(z - panel.z) <= panel.d / 2;
}

export function panelAt(x, z) {
  return PANELS.find((p) => isInsidePanel(x, z, p)) || null;
}

const MINE_WORK_SPOTS = [
  { x: 30, z: 15, task: 'Drilling Panel 17-B', job: 'pickaxe' },
  { x: 8, z: 24, task: 'Checking Roof Bolts', job: 'survey' },
  { x: 54, z: 8, task: 'Seam Scaling', job: 'pickaxe' },
  { x: -85, z: -65, task: 'Drilling Panel 18-A', job: 'pickaxe' },
  { x: -62, z: -50, task: 'Surveying Drift', job: 'survey' },
  { x: 110, z: -75, task: 'Seam Inspection', job: 'survey' },
  { x: -55, z: 25, task: 'Ventilation Check', job: 'survey' },
  { x: 25, z: 12, task: 'Monitoring Haulage', job: 'survey' },
  { x: -115, z: 38, task: 'Shaft Load Check', job: 'survey' },
];

// Deterministic PRNG seeded per store instance
let rngState = 246813579;
function nextRand() {
  rngState = (rngState * 1664525 + 1013904223) >>> 0;
  return rngState / 4294967296;
}

// Gentle deterministic separation so sensor nodes at identical lat/lng don't sit on top of each other
function separatePoints(items, minDist) {
  const pts = items.map((p) => ({ ...p }));
  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[j].x - pts[i].x;
        const dz = pts[j].z - pts[i].z;
        const d = Math.hypot(dx, dz) || 0.1;
        if (d < minDist) {
          const push = (minDist - d) / 2;
          const nx = dx / d;
          const nz = dz / d;
          pts[i].x -= nx * push;
          pts[i].z -= nz * push;
          pts[j].x += nx * push;
          pts[j].z += nz * push;
        }
      }
    }
  }
  return pts.map((p) => ({
    ...p,
    x: Math.max(-175, Math.min(175, p.x)),
    z: Math.max(-175, Math.min(175, p.z)),
  }));
}

// Shared live singleton read directly inside both R3F useFrame and 2D requestAnimationFrame
export const mineTwin = {
  sensors: [],
  primaryNodeId: null,
  workers: [],
  workTargets: [...MINE_WORK_SPOTS],
  lastStepAt: 0,
  elapsed: 0,
};

function rebuildWorkTargets() {
  const nodeTargets = mineTwin.sensors
    .filter((s) => s.id === mineTwin.primaryNodeId || ['CRITICAL', 'WARNING', 'DANGER'].includes(String(s.status || '').toUpperCase()))
    .map((s) => ({
      x: s.x,
      z: s.z,
      task: `Inspecting ${s.id}`,
      job: 'inspect',
      nodeId: s.id,
      nodeX: s.x,
      nodeZ: s.z,
    }));
  mineTwin.workTargets = [...MINE_WORK_SPOTS, ...nodeTargets];
}

/**
 * Sync live telemetry/metadata from React props into mineTwin WITHOUT resetting miner positions.
 * Switching 2D <-> 3D keeps every single miner in the exact same spot doing the exact same job!
 */
export function syncMineTwin(rawSensors = [], rawWorkers = []) {
  const visible = pickVisibleSensors(rawSensors, 18);
  const primaryId = getPrimaryNodeId(visible);
  const positionedSensors = separatePoints(
    visible.map((s, idx) => {
      const [x, z] = geoToScene(s.lat, s.lng, idx, visible.length);
      return { ...s, x, z };
    }),
    22
  );
  mineTwin.sensors = positionedSensors;
  mineTwin.primaryNodeId = primaryId;
  rebuildWorkTargets();

  const incoming = (rawWorkers || []).slice(0, 18);
  const existingById = new Map(mineTwin.workers.map((w) => [String(w.id ?? w.code), w]));

  const nextWorkers = incoming.map((w, idx) => {
    const key = String(w.id ?? w.code ?? idx);
    const prev = existingById.get(key);
    if (prev) {
      return {
        ...prev,
        ...w,
        // preserve live roaming motion state
        x: prev.x,
        z: prev.z,
        tx: prev.tx,
        tz: prev.tz,
        heading: prev.heading,
        mode: prev.mode,
        timer: prev.timer,
        job: prev.job,
        taskLabel: prev.taskLabel,
        targetNodeId: prev.targetNodeId,
        targetNodeX: prev.targetNodeX,
        targetNodeZ: prev.targetNodeZ,
        speed: prev.speed,
        inCriticalPanel: prev.inCriticalPanel,
      };
    }

    const [hx, hz] = geoToScene(w.lat, w.lng, idx, incoming.length);
    const target = mineTwin.workTargets[idx % mineTwin.workTargets.length] || MINE_WORK_SPOTS[0];
    const startWorking = idx % 2 === 0;
    const x = startWorking ? target.x + (nextRand() - 0.5) * 20 : hx;
    const z = startWorking ? target.z + (nextRand() - 0.5) * 18 : hz;
    return {
      ...w,
      x: Math.max(-170, Math.min(170, x)),
      z: Math.max(-170, Math.min(170, z)),
      tx: target.x + (nextRand() - 0.5) * 20,
      tz: target.z + (nextRand() - 0.5) * 18,
      heading: nextRand() * Math.PI * 2,
      mode: startWorking ? 'work' : 'walk',
      timer: 0.8 + nextRand() * 3.0,
      job: target.job || (idx % 3 === 0 ? 'pickaxe' : idx % 3 === 1 ? 'inspect' : 'survey'),
      taskLabel: target.task || 'Working Underground',
      targetNodeId: target.nodeId ?? null,
      targetNodeX: target.nodeX ?? null,
      targetNodeZ: target.nodeZ ?? null,
      speed: 12 + nextRand() * 8,
      inCriticalPanel: isInsidePanel(x, z, PANELS[0]),
    };
  });

  // Gentle spread on freshly initialized workers so they don't stack
  if (existingById.size === 0 && nextWorkers.length > 1) {
    const spread = separatePoints(nextWorkers, 16);
    spread.forEach((p, i) => {
      nextWorkers[i].x = p.x;
      nextWorkers[i].z = p.z;
    });
  }

  mineTwin.workers = nextWorkers;
}

/**
 * Step shared simulation forward. Deduplicated by timestamp so mounting BOTH 2D & 3D simultaneously
 * (e.g., DigitalTwinModal open over DigitalTwinView) keeps motion strictly 1x real time.
 */
export function stepMineTwin(nowMs) {
  if (!mineTwin.lastStepAt) {
    mineTwin.lastStepAt = nowMs;
    return;
  }
  const rawDt = (nowMs - mineTwin.lastStepAt) / 1000;
  if (rawDt < 0.008) return; // already stepped this frame by another view
  const dt = Math.min(rawDt, 0.05);
  mineTwin.lastStepAt = nowMs;
  mineTwin.elapsed += dt;

  const pool = mineTwin.workTargets.length ? mineTwin.workTargets : MINE_WORK_SPOTS;

  for (let i = 0; i < mineTwin.workers.length; i++) {
    const st = mineTwin.workers[i];
    if (st.mode === 'walk') {
      const dx = st.tx - st.x;
      const dz = st.tz - st.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 4) {
        st.mode = 'work';
        st.timer = 2.6 + nextRand() * 3.4;
      } else {
        const step = Math.min(dist, st.speed * dt);
        st.x += (dx / dist) * step;
        st.z += (dz / dist) * step;
        const desiredHeading = Math.atan2(dx, dz);
        let diff = desiredHeading - st.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        st.heading += diff * Math.min(1, dt * 7);
      }
    } else {
      st.timer -= dt;
      if (st.timer <= 0) {
        const pick = pool[Math.floor(nextRand() * pool.length)];
        st.tx = Math.max(-170, Math.min(170, pick.x + (nextRand() - 0.5) * 26));
        st.tz = Math.max(-170, Math.min(170, pick.z + (nextRand() - 0.5) * 22));
        st.job = pick.job || (nextRand() > 0.5 ? 'pickaxe' : 'survey');
        st.taskLabel = pick.task || 'Working Underground';
        st.targetNodeId = pick.nodeId ?? null;
        st.targetNodeX = pick.nodeX ?? null;
        st.targetNodeZ = pick.nodeZ ?? null;
        st.mode = 'walk';
      }
    }
    st.inCriticalPanel = isInsidePanel(st.x, st.z, PANELS[0]);
  }
}

export function getWorkerActivity(worker) {
  if (!worker) return 'Working Underground';
  return worker.mode === 'walk' ? `Moving to ${worker.taskLabel}` : worker.taskLabel;
}
