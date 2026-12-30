import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FAULT_LINE,
  MAIN_TUNNEL_PTS,
  PANELS,
  PLANT_POS,
  SHAFT_POS,
  SUBSIDENCE_CENTER,
  getWorkerActivity,
  mineTwin,
  sceneTo2D,
  statusColor,
  stepMineTwin,
  syncMineTwin,
} from '../../utils/mineTwinStore';

/**
 * Mine2DMap: Live architectural 2D floor map linked 1:1 to UnifiedMine3D via shared mineTwinStore.
 * Switching 2D <-> 3D keeps every sensor node, panel, shaft, tunnel, and moving miner in the exact same spot.
 */
export default function Mine2DMap({
  activeHotspot,
  onSelectHotspot,
  layerControls = {},
  whatIfDeformation = 0,
  liveRisk = 0,
  sensors = [],
  workers = [],
  routes = [],
  showLabels = false,
  selectedObj = null,
  onSelectObj,
}) {
  const [hovered, setHovered] = useState(null);
  const minerGroupRefs = useRef([]);
  const minerBaseRingRefs = useRef([]);
  const minerWorkRingRefs = useRef([]);
  const minerLinkRefs = useRef([]);
  const beaconRefs = useRef({});

  // Sync telemetry/metadata into shared store without resetting live roaming miners
  useMemo(() => {
    syncMineTwin(sensors, workers);
  }, [sensors, workers]);

  const visibleSensors = mineTwin.sensors;
  const primaryNodeId = mineTwin.primaryNodeId;
  const visibleWorkers = mineTwin.workers;

  const cfg = {
    subsidence: layerControls.subsidenceZone ?? layerControls.subsidence ?? true,
    water: layerControls.waterTable ?? layerControls.water ?? true,
    panels: layerControls.undergroundPanels ?? layerControls.panels ?? true,
    tunnels: layerControls.tunnelNetwork ?? layerControls.tunnels ?? true,
    sensors: layerControls.sensors ?? true,
    workers: layerControls.workers ?? layerControls.tunnelNetwork ?? true,
    faults: layerControls.faults ?? true,
    infrastructure: layerControls.infrastructure ?? true,
    insar: layerControls.insarOverlay ?? false,
  };

  const stressNorm = Math.max(0, Math.min(1, (whatIfDeformation + 30) / 130));
  const discScale = 0.65 + stressNorm * 0.85;
  const bowlColor = whatIfDeformation >= 35 ? '#dc2626' : whatIfDeformation >= 0 ? '#d97706' : '#15803d';
  const bowlTint = whatIfDeformation >= 35 ? 'rgb(var(--rd-500))' : whatIfDeformation >= 0 ? 'rgb(var(--am-500))' : 'rgb(var(--gr-500))';

  const avgDisp = useMemo(() => {
    const vals = (sensors || [])
      .map((s) => Number(s.displacement ?? s.displacement_rate_mm_hr ?? s.value))
      .filter((v) => isFinite(v) && v >= 0);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  }, [sensors]);
  const projectedSag = Math.max(0, avgDisp * (1 + whatIfDeformation / 100)).toFixed(1);

  const safeRoute = routes?.find((r) => r.status === 'SAFE');
  const blockedRoute = routes?.find((r) => r.status === 'BLOCKED');

  const [bowlX, bowlY] = sceneTo2D(SUBSIDENCE_CENTER.x, SUBSIDENCE_CENTER.z);
  const [shaftX, shaftY] = sceneTo2D(SHAFT_POS.x, SHAFT_POS.z);
  const [plantX, plantY] = sceneTo2D(PLANT_POS.x, PLANT_POS.z);
  const tunnelPts = useMemo(() => MAIN_TUNNEL_PTS.map(([x, z]) => sceneTo2D(x, z)), []);
  const tunnelPath = `M ${tunnelPts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')}`;

  // Drive smooth 60fps SVG sync straight from the shared mineTwin store (zero React re-renders)
  useEffect(() => {
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    let rafId = 0;
    const tick = (nowMs) => {
      stepMineTwin(nowMs);
      const t = nowMs / 1000;

      // Highlighted sensor node beacon pulse
      Object.entries(beaconRefs.current).forEach(([id, el]) => {
        if (!el) return;
        const isPrimary = id === mineTwin.primaryNodeId;
        const phase = (t * (isPrimary ? 0.85 : 0.65) + (id.length % 5) * 0.2) % 1;
        el.setAttribute('r', (11 + phase * (isPrimary ? 24 : 15)).toFixed(1));
        el.setAttribute('stroke-opacity', ((1 - phase) * (isPrimary ? 0.92 : 0.65)).toFixed(2));
      });

      // Exact 1:1 miner position, panel-breach alert ring, work pulse, and node inspection link
      mineTwin.workers.forEach((st, idx) => {
        const [mx, my] = sceneTo2D(st.x, st.z);
        const g = minerGroupRefs.current[idx];
        if (g) g.setAttribute('transform', `translate(${mx.toFixed(1)}, ${my.toFixed(1)})`);

        const baseRing = minerBaseRingRefs.current[idx];
        if (baseRing) {
          baseRing.setAttribute('fill', st.inCriticalPanel ? '#dc2626' : statusColor(st.status));
        }

        const workRing = minerWorkRingRefs.current[idx];
        if (workRing) {
          if (st.mode === 'work') {
            const p = (t * 0.95 + idx * 0.25) % 1;
            workRing.setAttribute('r', (8.5 + p * 8.5).toFixed(1));
            workRing.setAttribute('stroke-opacity', ((1 - p) * 0.82).toFixed(2));
            workRing.setAttribute('stroke', st.inCriticalPanel ? '#dc2626' : '#f58a4b');
            workRing.setAttribute('visibility', 'visible');
          } else {
            workRing.setAttribute('visibility', 'hidden');
          }
        }

        const link = minerLinkRefs.current[idx];
        if (link) {
          if (st.mode === 'work' && st.job === 'inspect' && st.targetNodeX != null && st.targetNodeZ != null) {
            const [nx, ny] = sceneTo2D(st.targetNodeX, st.targetNodeZ);
            link.setAttribute('x1', mx.toFixed(1));
            link.setAttribute('y1', my.toFixed(1));
            link.setAttribute('x2', nx.toFixed(1));
            link.setAttribute('y2', ny.toFixed(1));
            link.setAttribute('visibility', 'visible');
          } else {
            link.setAttribute('visibility', 'hidden');
          }
        }
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [visibleWorkers.length, visibleSensors.length]);

  const handleSelect = (obj, fallbackHotspot) => {
    onSelectObj?.(obj);
    if (fallbackHotspot && onSelectHotspot) onSelectHotspot(fallbackHotspot);
  };

  return (
    <div className="relative w-full h-full min-h-[460px] lg:min-h-[520px] bg-[rgb(var(--n-950))] flex flex-col select-none overflow-hidden">
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center p-2 sm:p-3">
        <svg
          viewBox="0 0 900 540"
          className="w-full h-full"
          preserveAspectRatio="xMidYMid meet"
          onClick={() => onSelectObj?.(null)}
        >
          <defs>
            <pattern id="tm2dGridMajor" width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgb(var(--n-700))" strokeWidth="0.7" strokeOpacity="0.5" />
            </pattern>
            <pattern id="tm2dGridMinor" width="15" height="15" patternUnits="userSpaceOnUse">
              <path d="M 15 0 L 0 0 0 15" fill="none" stroke="rgb(var(--n-700))" strokeWidth="0.3" strokeOpacity="0.22" />
            </pattern>
          </defs>

          <rect width="900" height="540" rx="10" fill="rgb(var(--n-950))" />
          <rect width="900" height="540" rx="10" fill="url(#tm2dGridMinor)" />
          <rect width="900" height="540" rx="10" fill="url(#tm2dGridMajor)" />

          {/* Site Lease Boundary */}
          <rect x="38" y="34" width="824" height="466" rx="12" fill="none" stroke="rgb(var(--n-700))" strokeWidth="1.5" strokeDasharray="7,5" />
          <text x="56" y="56" fill="rgb(var(--n-400))" fontSize="11" fontWeight="700">
            JHARIA COLLIERY · LINKED 2D/3D FLOOR PLAN (SEAM XII)
          </text>

          {/* Aquifer Frame */}
          {cfg.water && (
            <g>
              <rect x="62" y="68" width="776" height="414" rx="14" fill="#0284c7" fillOpacity="0.06" stroke="#0284c7" strokeOpacity="0.32" strokeWidth="1.2" strokeDasharray="5,5" />
              <text x="824" y="88" fill="#0284c7" fontSize="11" fontWeight="700" textAnchor="end">
                Aquifer Boundary (-45 m)
              </text>
            </g>
          )}

          {/* Deterministic InSAR Overlay */}
          {cfg.insar && (
            <g opacity="0.32">
              {Array.from({ length: 5 }).map((_, r) =>
                Array.from({ length: 8 }).map((__, c) => {
                  const val = ((r * 7 + c * 3) % 10) / 10;
                  const fill = val > 0.7 ? '#dc2626' : val > 0.4 ? '#d97706' : '#0284c7';
                  return <rect key={`${r}-${c}`} x={bowlX - 160 + c * 40} y={bowlY - 80 + r * 32} width="38" height="30" rx="3" fill={fill} />;
                })
              )}
            </g>
          )}

          {/* Shared Longwall Panels (exact 1:1 with UnifiedMine3D) */}
          {cfg.panels &&
            PANELS.map((p) => {
              const [px, py] = sceneTo2D(p.x, p.z);
              const pw = p.w * 1.72;
              const pd = p.d * 1.04;
              const isSelected = selectedObj?.id === p.id || activeHotspot === p.id;
              return (
                <g
                  key={p.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHovered({ title: p.name, sub: `${p.sub} · Click to inspect` })}
                  onMouseLeave={() => setHovered(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelect(
                      { kind: 'structure', id: p.id, data: { name: p.label, type: 'Longwall Panel', status: p.status, detail: 'Active coal extraction panel at Seam XII depth.' } },
                      p.id === 'panel17' ? 'panel17' : 'panel18'
                    );
                  }}
                >
                  <rect
                    x={px - pw / 2}
                    y={py - pd / 2}
                    width={pw}
                    height={pd}
                    rx="10"
                    fill={p.color}
                    fillOpacity={isSelected ? 0.24 : 0.12}
                    stroke={p.color}
                    strokeWidth={isSelected ? 2.6 : 1.8}
                    strokeDasharray={p.status === 'CRITICAL' ? '6,3' : '4,3'}
                  />
                  <text x={px} y={py - pd / 2 + 18} fill={p.color} fontSize="12" fontWeight="700" textAnchor="middle">
                    {p.name}
                  </text>
                  <text x={px} y={py - pd / 2 + 32} fill="rgb(var(--n-400))" fontSize="10.5" fontWeight="600" textAnchor="middle">
                    {p.sub}
                  </text>
                </g>
              );
            })}

          {/* Subsidence Trough Rings */}
          {cfg.subsidence && (
            <g
              className="cursor-pointer"
              onMouseEnter={() => setHovered({ title: 'Subsidence Trough', sub: `Avg projected sag: -${projectedSag} mm · Risk ${liveRisk}%` })}
              onMouseLeave={() => setHovered(null)}
              onClick={(e) => {
                e.stopPropagation();
                handleSelect(
                  { kind: 'structure', id: 'subsidence', data: { name: 'Subsidence Trough', type: 'Deformation Zone', status: whatIfDeformation >= 35 ? 'CRITICAL' : 'MONITORED', detail: `Projected average displacement: ${projectedSag} mm (Risk ${liveRisk}%).` } },
                  'subsidence'
                );
              }}
            >
              <ellipse cx={bowlX} cy={bowlY} rx={116 * discScale} ry={70 * discScale} fill={bowlColor} fillOpacity="0.12" stroke={bowlColor} strokeWidth="1.5" strokeDasharray="5,4" />
              <ellipse cx={bowlX} cy={bowlY} rx={64 * discScale} ry={40 * discScale} fill={bowlColor} fillOpacity="0.22" stroke={bowlColor} strokeWidth="2" />
              <g transform={`translate(${bowlX}, ${bowlY + 70 * discScale + 18})`}>
                <rect x="-66" y="-11" width="132" height="20" rx="10" fill="rgb(var(--n-900))" stroke={bowlColor} strokeWidth="1" />
                <text y="3" fill={bowlTint} fontSize="11" fontWeight="700" textAnchor="middle">
                  Subsidence -{projectedSag} mm
                </text>
              </g>
            </g>
          )}

          {/* Geological Fault Line F-03 */}
          {cfg.faults && (
            <g
              className="cursor-pointer"
              onMouseEnter={() => setHovered({ title: 'Damodar Fault F-03', sub: 'Active shear zone intersecting Panel 17-B' })}
              onMouseLeave={() => setHovered(null)}
              onClick={(e) => {
                e.stopPropagation();
                handleSelect(
                  { kind: 'structure', id: 'fault03', data: { name: 'Damodar Fault F-03', type: 'Geological Fault Plane', status: 'MONITORED', detail: 'Active shear zone intersecting overburden strata above Panel 17-B.' } },
                  'subsidence'
                );
              }}
            >
              <line
                x1={sceneTo2D(FAULT_LINE.x1, FAULT_LINE.z1)[0]}
                y1={sceneTo2D(FAULT_LINE.x1, FAULT_LINE.z1)[1]}
                x2={sceneTo2D(FAULT_LINE.x2, FAULT_LINE.z2)[0]}
                y2={sceneTo2D(FAULT_LINE.x2, FAULT_LINE.z2)[1]}
                stroke="#dc2626"
                strokeWidth="2.4"
                strokeDasharray="8,5"
                strokeOpacity="0.85"
              />
              <g transform={`translate(${sceneTo2D(142, 16)[0]}, ${sceneTo2D(142, 16)[1] - 18})`}>
                <rect x="-38" y="-10" width="76" height="19" rx="9.5" fill="rgb(var(--rd-950))" stroke="rgb(var(--rd-800))" strokeWidth="1" />
                <text y="3.5" fill="rgb(var(--rd-500))" fontSize="10.5" fontWeight="700" textAnchor="middle">
                  Fault F-03
                </text>
              </g>
            </g>
          )}

          {/* Main Tunnel Drift + Safe Escape Route */}
          {cfg.tunnels && (
            <g
              className="cursor-pointer"
              onMouseEnter={() => setHovered({ title: safeRoute?.name || 'Main Drift Corridor', sub: blockedRoute && !safeRoute ? 'Route obstructed' : 'Cleared escape corridor' })}
              onMouseLeave={() => setHovered(null)}
              onClick={(e) => {
                e.stopPropagation();
                handleSelect(
                  { kind: 'structure', id: 'haulage', data: { name: safeRoute?.name || 'Main Drift Corridor', type: 'Evacuation & Haulage Tunnel', status: blockedRoute && !safeRoute ? 'BLOCKED' : 'SAFE', detail: safeRoute ? `Primary clear route: ${safeRoute.name}` : 'Main underground haulage corridor.' } },
                  'haulage'
                );
              }}
            >
              <path d={tunnelPath} fill="none" stroke="rgb(var(--n-700))" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
              <path d={tunnelPath} fill="none" stroke={blockedRoute && !safeRoute ? '#dc2626' : '#15803d'} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="8,6" />
              <g transform={`translate(${tunnelPts[3][0] - 8}, ${tunnelPts[3][1] + 24})`}>
                <rect x="-58" y="-10" width="116" height="20" rx="10" fill="rgb(var(--gr-950))" stroke="rgb(var(--gr-800))" strokeWidth="1" />
                <text y="4" fill="rgb(var(--gr-500))" fontSize="10.5" fontWeight="700" textAnchor="middle">
                  Escape Route
                </text>
              </g>
            </g>
          )}

          {/* Shaft 01 & Surface Plant (cleanly separated below tunnel) */}
          {cfg.infrastructure && (
            <g
              className="cursor-pointer"
              onMouseEnter={() => setHovered({ title: 'Pithead Shaft 01', sub: 'Main hoist & surface plant · Operational' })}
              onMouseLeave={() => setHovered(null)}
              onClick={(e) => {
                e.stopPropagation();
                handleSelect(
                  { kind: 'structure', id: 'shaft01', data: { name: 'Pithead Shaft 01', type: 'Main Access Shaft', status: 'OPERATIONAL', detail: 'Primary vertical hoist connecting surface to coal seam level.' } },
                  'surface'
                );
              }}
            >
              <line x1={shaftX} y1={shaftY + 13} x2={plantX} y2={plantY - 18} stroke="rgb(var(--n-600))" strokeWidth="2" strokeDasharray="3,3" />
              <rect x={plantX - 42} y={plantY - 18} width="84" height="36" rx="8" fill="rgb(var(--n-900))" stroke="rgb(var(--n-600))" strokeWidth="1.5" />
              <text x={plantX} y={plantY + 4} fill="rgb(var(--n-100))" fontSize="10.5" fontWeight="700" textAnchor="middle">
                PLANT
              </text>
              <circle cx={shaftX} cy={shaftY} r="14" fill="rgb(var(--n-900))" stroke="rgb(var(--cu-500))" strokeWidth="2.8" />
              <circle cx={shaftX} cy={shaftY} r="5.5" fill="rgb(var(--cu-500))" />
              <text x={shaftX} y={shaftY - 22} fill="rgb(var(--n-100))" fontSize="11" fontWeight="700" textAnchor="middle">
                Shaft 01
              </text>
            </g>
          )}

          {/* Active miner-to-node inspection link lines (synced with 3D) */}
          {cfg.workers &&
            visibleWorkers.map((w, idx) => (
              <line
                key={`link-${w.id || w.code || idx}`}
                ref={(el) => { minerLinkRefs.current[idx] = el; }}
                stroke="#f58a4b"
                strokeWidth="1.6"
                strokeDasharray="4,3"
                strokeOpacity="0.88"
                visibility="hidden"
                pointerEvents="none"
              />
            ))}

          {/* Live Workers (exact same position, panel-breach state & task as 3D) */}
          {cfg.workers &&
            visibleWorkers.map((w, idx) => {
              const [wx, wy] = sceneTo2D(w.x, w.z);
              const color = w.inCriticalPanel ? '#dc2626' : statusColor(w.status);
              const isDanger = w.inCriticalPanel || ['DANGER', 'CRITICAL', 'EVACUATE'].includes(String(w.status || '').toUpperCase());
              const isSelected = selectedObj?.kind === 'worker' && selectedObj?.data?.id === w.id;
              return (
                <g
                  key={w.id || w.code || idx}
                  ref={(el) => { minerGroupRefs.current[idx] = el; }}
                  transform={`translate(${wx.toFixed(1)}, ${wy.toFixed(1)})`}
                  className="cursor-pointer"
                  onMouseEnter={() => {
                    const live = mineTwin.workers[idx] || w;
                    setHovered({ title: `${live.name || live.code}`, sub: `Miner · ${getWorkerActivity(live)} · ${live.inCriticalPanel ? 'IN PANEL 17-B' : live.status}` });
                  }}
                  onMouseLeave={() => setHovered(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    const live = mineTwin.workers[idx] || w;
                    handleSelect({ kind: 'worker', id: live.id, data: { ...live, current_activity: getWorkerActivity(live) } }, null);
                  }}
                >
                  <circle
                    ref={(el) => { minerWorkRingRefs.current[idx] = el; }}
                    r="11"
                    fill="none"
                    stroke="#f58a4b"
                    strokeWidth="1.8"
                    visibility="hidden"
                    pointerEvents="none"
                  />
                  {isSelected && <circle r="13" fill="none" stroke="rgb(var(--cu-500))" strokeWidth="2" />}
                  <circle
                    ref={(el) => { minerBaseRingRefs.current[idx] = el; }}
                    r="7.2"
                    fill={color}
                    stroke="rgb(var(--n-900))"
                    strokeWidth="1.6"
                  />
                  <circle r="3.4" fill={isDanger ? '#dc2626' : '#facc15'} />
                </g>
              );
            })}

          {/* Live Sensors — exact 1:1 coords with 3D; NODE-017 highlighted right in place */}
          {cfg.sensors &&
            visibleSensors.map((s, idx) => {
              const [sx, sy] = sceneTo2D(s.x, s.z);
              const color = statusColor(s.status);
              const upStatus = String(s.status || '').toUpperCase();
              const isCrit = upStatus === 'CRITICAL' || upStatus === 'DANGER';
              const isWarn = upStatus === 'WARNING' || upStatus === 'CAUTION';
              const isPrimary = s.id === primaryNodeId;
              const isSelected = selectedObj?.kind === 'sensor' && selectedObj?.data?.id === s.id;
              const highlight = isPrimary || isCrit || isWarn || isSelected;
              const labelOn = isPrimary || isSelected || (showLabels && (isCrit || isWarn));
              const nodeFill = isPrimary && !isCrit ? '#f58a4b' : color;

              return (
                <g
                  key={s.id || idx}
                  transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)})`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHovered({ title: `${isPrimary ? 'OUR NODE · ' : ''}${s.id} · ${s.status}`, sub: `${s.name || s.type || 'Sensor'} · Disp: ${s.displacement ?? s.displacement_rate_mm_hr ?? s.value ?? '—'} mm` })}
                  onMouseLeave={() => setHovered(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelect({ kind: 'sensor', id: s.id, data: s }, s.id?.includes('17') ? 'panel17' : 'subsidence');
                  }}
                >
                  {highlight && (
                    <circle
                      ref={(el) => { beaconRefs.current[s.id] = el; }}
                      r={isPrimary ? 20 : 15}
                      fill="none"
                      stroke={isPrimary ? '#f58a4b' : nodeFill}
                      strokeWidth={isPrimary ? 2.4 : 1.8}
                      strokeOpacity="0.8"
                      pointerEvents="none"
                    />
                  )}
                  {(isPrimary || isSelected) && (
                    <polygon points="0,-16 16,0 0,16 -16,0" fill="none" stroke="#f58a4b" strokeWidth="2.2" />
                  )}
                  <polygon
                    points={isPrimary ? '0,-11.5 11.5,0 0,11.5 -11.5,0' : '0,-9.5 9.5,0 0,9.5 -9.5,0'}
                    fill={nodeFill}
                    stroke="rgb(var(--n-900))"
                    strokeWidth="1.8"
                  />
                  {labelOn && (
                    <g transform={isPrimary ? 'translate(0, -28)' : 'translate(0, -22)'}>
                      <rect
                        x={isPrimary ? '-68' : '-36'}
                        y="-10.5"
                        width={isPrimary ? '136' : '72'}
                        height="21"
                        rx="10.5"
                        fill={isCrit ? 'rgb(var(--rd-950))' : isWarn ? 'rgb(var(--am-950))' : 'rgb(var(--cu-950))'}
                        stroke={isPrimary || isSelected ? '#f58a4b' : isCrit ? 'rgb(var(--rd-800))' : isWarn ? 'rgb(var(--am-800))' : 'rgb(var(--cu-500))'}
                        strokeWidth={isPrimary ? 1.8 : 1}
                      />
                      <text
                        y="4"
                        fill={isCrit ? 'rgb(var(--rd-500))' : isWarn ? 'rgb(var(--am-500))' : 'rgb(var(--cu-500))'}
                        fontSize="11"
                        fontWeight="700"
                        textAnchor="middle"
                      >
                        {isPrimary ? `NODE: ${s.id} · ${upStatus || 'ACTIVE'}` : s.id}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
        </svg>

        {/* Instant Hover Info Pill */}
        {hovered && (
          <div
            className="tm-panel-enter absolute top-4 left-4 px-3.5 py-2 rounded-[10px] pointer-events-none text-xs"
            style={{ background: 'rgb(var(--n-900))', border: '1px solid rgb(var(--n-700))', color: 'rgb(var(--n-100))' }}
          >
            <div className="font-bold">{hovered.title}</div>
            <div className="text-[11px]" style={{ color: 'rgb(var(--n-400))' }}>{hovered.sub}</div>
          </div>
        )}

        {/* Synced Badge (top-right left of compass) */}
        <div
          className="absolute top-4 right-16 px-2.5 py-1 rounded-full text-[11px] font-bold pointer-events-none inline-flex items-center gap-1.5"
          style={{ background: 'rgb(var(--gr-950))', color: 'rgb(var(--gr-500))', border: '1px solid rgb(var(--gr-800))' }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'rgb(var(--gr-500))', animation: 'cxLivePulse 1.8s ease-in-out infinite' }} />
          2D ↔ 3D Synced
        </div>

        {/* Compact Compass Badge */}
        <div
          className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center pointer-events-none"
          style={{ background: 'rgb(var(--n-900))', border: '1px solid rgb(var(--n-700))' }}
        >
          <span className="absolute top-0.5 text-[10px] font-bold" style={{ color: 'rgb(var(--rd-500))' }}>N</span>
          <svg className="w-4 h-4 mt-1" viewBox="0 0 24 24" aria-hidden="true">
            <polygon points="12,3 14.5,12 12,10.5 9.5,12" fill="rgb(var(--rd-500))" />
            <polygon points="12,21 14.5,12 12,13.5 9.5,12" fill="rgb(var(--n-500))" />
          </svg>
        </div>

        {/* Theme-matched 100 m scale pill */}
        <div
          className="absolute bottom-4 left-4 px-2.5 py-0.5 rounded-full text-[11px] font-bold pointer-events-none"
          style={{ background: 'rgb(var(--n-900))', color: 'rgb(var(--n-100))', border: '1px solid rgb(var(--n-700))' }}
        >
          100 m
        </div>
      </div>

      {/* Compact Single-Line Symbol Key */}
      <div className="shrink-0 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 px-4 py-2 border-t border-slate-700 bg-[rgb(var(--n-900))] text-[11px] font-semibold text-slate-300">
        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rotate-45 inline-block ring-2 ring-[#f58a4b]" style={{ background: '#dc2626' }} /> Highlighted Node</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rotate-45 inline-block" style={{ background: '#15803d' }} /> Sensor</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full inline-block border" style={{ background: '#facc15', borderColor: '#15803d' }} /> Working Miner</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-2.5 rounded-sm inline-block border border-dashed" style={{ borderColor: '#dc2626', background: 'rgba(220,38,38,0.18)' }} /> Panel</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full inline-block border-2" style={{ borderColor: 'rgb(var(--cu-500))' }} /> Shaft</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-4 h-0.5 inline-block border-b-2 border-dashed" style={{ borderColor: '#15803d' }} /> Escape Route</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-4 h-0.5 inline-block border-b-2 border-dashed" style={{ borderColor: '#dc2626' }} /> Fault Line</span>
      </div>
    </div>
  );
}
