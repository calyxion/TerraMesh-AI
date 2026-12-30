import React, { useState, useRef } from 'react';
import { X, Box, Sliders, Radio, Users, Cpu, Layers, Tag, Play, Pause, ZoomIn, ZoomOut, RefreshCw } from 'lucide-react';
import { useMineData } from '../../context/MineDataContext';
import UnifiedMine3D, { statusColor } from '../shared/UnifiedMine3D';
import LiquidTabs from '../shared/LiquidTabs';

export default function DigitalTwinModal({ isOpen, onClose }) {
  const { sensors, workers, evacuation, aiRisk, isOffline, lastSyncSeconds } = useMineData();

  const [stress, setStress] = useState(0);
  const [activePreset, setActivePreset] = useState('ISOMETRIC');
  const [showLabels, setShowLabels] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [selectedObj, setSelectedObj] = useState(null);
  const twinRef = useRef(null);

  const [layers, setLayers] = useState({
    surface: true,
    subsidence: true,
    strata: true,
    water: true,
    panels: true,
    tunnels: true,
    sensors: true,
    workers: true,
    faults: true,
    infrastructure: true,
  });

  if (!isOpen) return null;

  const liveRisk = typeof aiRisk?.current_risk_score === 'number' ? Math.round(aiRisk.current_risk_score) : 0;
  const rawProjectedRisk = Math.max(0, Math.round(liveRisk * (1 + stress / 100)));
  const projectedRisk = Math.min(100, rawProjectedRisk);
  const overloadPct = Math.max(0, rawProjectedRisk - 100);
  const avgDisp = (() => {
    const vals = (sensors || [])
      .map((s) => Number(s.displacement ?? s.displacement_rate_mm_hr ?? s.value))
      .filter((v) => isFinite(v) && v >= 0);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  })();
  const projectedSag = Math.max(0, avgDisp * (1 + stress / 100)).toFixed(1);
  const critSensors = (sensors || []).filter((s) => {
    const st = String(s.status || '').toUpperCase();
    return st === 'CRITICAL' || st === 'DANGER';
  }).length;

  const toggleLayer = (key) => setLayers((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 md:p-6 bg-black/55 font-sans">
      <div className="relative w-full max-w-7xl max-h-[92vh] overflow-hidden flex flex-col rounded-[14px] bg-[rgb(var(--n-900))] border border-slate-700 text-[rgb(var(--n-100))]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
              style={{ background: 'rgb(var(--cu-950))', border: '1px solid rgb(var(--cu-800))', color: 'rgb(var(--cu-500))' }}
            >
              <Box className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-100 truncate">Digital Mine Twin</h2>
              <p className="text-xs text-slate-400">
                {isOffline ? 'Offline snapshot' : `Live telemetry · Synced ${lastSyncSeconds}s ago`} · {(sensors || []).length} nodes · {(workers || []).length} miners
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
              style={{
                background: showLabels ? 'rgb(var(--cu-950))' : 'rgb(var(--n-950))',
                color: showLabels ? 'rgb(var(--cu-500))' : 'rgb(var(--n-300))',
                border: showLabels ? '1px solid rgb(var(--cu-500))' : '1px solid rgb(var(--n-700))',
              }}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>{showLabels ? 'Labels ON' : 'Labels OFF'}</span>
            </button>
            <button type="button" onClick={onClose} className="tm-icon-btn !w-8 !h-8" aria-label="Close Digital Twin">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
          {/* 3D Viewport */}
          <div className="lg:col-span-8 flex flex-col rounded-[12px] border border-slate-700 overflow-hidden bg-[rgb(var(--n-950))] min-h-[440px]">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-700 bg-[rgb(var(--n-900))]">
              <LiquidTabs
                size="xs"
                value={activePreset}
                onChange={setActivePreset}
                ariaLabel="Camera preset"
                items={['ISOMETRIC', 'TOP', 'SECTION', 'TUNNELS'].map((p) => ({ id: p, label: p }))}
              />
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer"
                  style={
                    autoRotate
                      ? { background: 'rgb(var(--cu-500))', color: 'rgb(var(--on))' }
                      : { background: 'rgb(var(--n-950))', color: 'rgb(var(--n-300))', border: '1px solid rgb(var(--n-700))' }
                  }
                >
                  {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>Orbit</span>
                </button>
                <button type="button" onClick={() => twinRef.current?.zoomIn()} className="tm-icon-btn !w-7 !h-7" title="Zoom In"><ZoomIn className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => twinRef.current?.zoomOut()} className="tm-icon-btn !w-7 !h-7" title="Zoom Out"><ZoomOut className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => twinRef.current?.resetCamera()} className="tm-icon-btn !w-7 !h-7" title="Reset View"><RefreshCw className="w-3.5 h-3.5" /></button>
              </div>
            </div>

            <div className="relative flex-1 min-h-[380px]">
              <UnifiedMine3D
                ref={twinRef}
                sensors={sensors}
                workers={workers}
                routes={evacuation?.routes}
                liveRisk={liveRisk}
                stress={stress}
                layers={layers}
                showLabels={showLabels}
                preset={activePreset}
                autoRotate={autoRotate}
                selectedObj={selectedObj}
                onSelectObj={setSelectedObj}
              />
            </div>

            <div className="flex items-center justify-between px-4 py-2 border-t border-slate-700 bg-[rgb(var(--n-900))] text-xs text-slate-400">
              <span>Live Status: <strong style={{ color: critSensors > 0 ? 'rgb(var(--rd-500))' : 'rgb(var(--gr-500))' }}>{critSensors} critical</strong></span>
              <span>Click any node, miner, shaft, or panel to inspect · Drag to orbit</span>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="lg:col-span-4 space-y-3 overflow-y-auto pr-0.5 text-xs">
            <div className="p-4 rounded-[12px] bg-[rgb(var(--n-950))] border border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-100 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5" style={{ color: 'rgb(var(--cu-500))' }} />
                  Stress Projection
                </span>
                <span
                  className="px-2 py-0.5 rounded-full font-bold text-[11px]"
                  style={{ background: 'rgb(var(--cu-950))', color: 'rgb(var(--cu-500))', border: '1px solid rgb(var(--cu-800))' }}
                >
                  {stress >= 0 ? `+${stress}%` : `${stress}%`}
                </span>
              </div>
              <input
                type="range"
                min="-30"
                max="100"
                step="5"
                value={stress}
                onChange={(e) => setStress(Number(e.target.value))}
                className="w-full h-1.5 rounded-lg cursor-pointer"
                style={{ accentColor: 'rgb(var(--cu-500))' }}
              />
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 rounded-[10px] bg-[rgb(var(--n-900))] border border-slate-700">
                  <span className="text-slate-400 block">Risk Score</span>
                  <strong className="text-base tabular-nums block leading-tight" style={{ color: projectedRisk >= 75 ? 'rgb(var(--rd-500))' : projectedRisk >= 50 ? 'rgb(var(--am-500))' : 'rgb(var(--gr-500))' }}>
                    {liveRisk}% → {projectedRisk}%
                  </strong>
                  {overloadPct > 0 && (
                    <span className="text-[11px] font-semibold" style={{ color: 'rgb(var(--rd-500))' }}>
                      +{overloadPct}% over limit
                    </span>
                  )}
                </div>
                <div className="p-2.5 rounded-[10px] bg-[rgb(var(--n-900))] border border-slate-700">
                  <span className="text-slate-400 block">Avg Displacement</span>
                  <strong className="text-base tabular-nums text-slate-100 block leading-tight">
                    {avgDisp.toFixed(1)} → {projectedSag} mm
                  </strong>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-[12px] bg-[rgb(var(--n-950))] border border-slate-700 space-y-2.5">
              <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" style={{ color: 'rgb(var(--cu-500))' }} />
                Layers
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: 'surface', label: 'Terrain' },
                  { key: 'subsidence', label: 'Subsidence' },
                  { key: 'strata', label: 'Strata Block' },
                  { key: 'water', label: 'Aquifer Water' },
                  { key: 'panels', label: 'Panels' },
                  { key: 'tunnels', label: 'Tunnels' },
                  { key: 'sensors', label: 'Sensors' },
                  { key: 'workers', label: 'Miners' },
                  { key: 'faults', label: 'Fault Plane' },
                  { key: 'infrastructure', label: 'Surface Plant' },
                ].map((item) => {
                  const on = layers[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleLayer(item.key)}
                      className="flex items-center justify-between px-3 py-2 rounded-[10px] cursor-pointer font-semibold"
                      style={{
                        background: on ? 'rgb(var(--cu-950))' : 'rgb(var(--n-900))',
                        color: on ? 'rgb(var(--cu-500))' : 'rgb(var(--n-400))',
                        border: on ? '1px solid rgb(var(--cu-500))' : '1px solid rgb(var(--n-700))',
                      }}
                    >
                      <span>{item.label}</span>
                      <span className="text-[11px] font-bold">{on ? 'ON' : 'OFF'}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 rounded-[12px] bg-[rgb(var(--n-950))] border border-slate-700 space-y-2.5">
              <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                {selectedObj?.kind === 'worker' ? <Users className="w-3.5 h-3.5" style={{ color: 'rgb(var(--cu-500))' }} /> :
                 selectedObj?.kind === 'sensor' ? <Cpu className="w-3.5 h-3.5" style={{ color: 'rgb(var(--cu-500))' }} /> :
                 <Radio className="w-3.5 h-3.5" style={{ color: 'rgb(var(--cu-500))' }} />}
                Selected Object
              </div>

              <div key={selectedObj?.id || 'none'} className="tm-panel-enter">
              {!selectedObj ? (
                <p className="text-xs text-slate-400 leading-relaxed">
                  Click any sensor node, LEGO miner, panel, shaft, or fault plane inside the 3D view to inspect its live telemetry.
                </p>
              ) : selectedObj.kind === 'sensor' ? (
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-sm text-slate-100">{selectedObj.data.id}</strong>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold text-white" style={{ background: statusColor(selectedObj.data.status) }}>
                      {selectedObj.data.status}
                    </span>
                  </div>
                  <div className="text-slate-400">{selectedObj.data.name || selectedObj.data.type} · {selectedObj.data.zone || 'Zone'}</div>
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <div className="p-2 rounded bg-[rgb(var(--n-900))] border border-slate-700">
                      <span className="text-slate-400 block">Tilt</span>
                      <strong className="text-slate-100 tabular-nums">{selectedObj.data.tilt ?? '—'}°</strong>
                    </div>
                    <div className="p-2 rounded bg-[rgb(var(--n-900))] border border-slate-700">
                      <span className="text-slate-400 block">Displacement</span>
                      <strong className="text-slate-100 tabular-nums">{selectedObj.data.displacement ?? selectedObj.data.displacement_rate_mm_hr ?? selectedObj.data.value ?? '—'} mm</strong>
                    </div>
                  </div>
                </div>
              ) : selectedObj.kind === 'worker' ? (
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-sm text-slate-100">{selectedObj.data.name || selectedObj.data.code}</strong>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold text-white" style={{ background: statusColor(selectedObj.data.status) }}>
                      {selectedObj.data.status}
                    </span>
                  </div>
                  <div className="text-slate-400">{selectedObj.data.code} · {selectedObj.data.zone || 'Underground'}</div>
                  <div className="text-slate-300">{selectedObj.data.role || 'Field Personnel'}</div>
                  {selectedObj.data.current_activity && (
                    <div className="mt-1 px-2.5 py-1 rounded-[8px] text-[11px] font-semibold" style={{ background: 'rgb(var(--cu-950))', color: 'rgb(var(--cu-500))', border: '1px solid rgb(var(--cu-800))' }}>
                      Task: {selectedObj.data.current_activity}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1 text-xs">
                  <strong className="text-sm text-slate-100 block">{selectedObj.data.name}</strong>
                  <span className="text-slate-400 block">{selectedObj.data.type} · {selectedObj.data.status}</span>
                  <p className="text-slate-300 leading-relaxed pt-1">{selectedObj.data.detail}</p>
                </div>
              )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
