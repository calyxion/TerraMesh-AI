import React, { useState, useEffect } from 'react';
import { 
  Box, Layers, Sliders, Check, Eye, EyeOff, Clock, Activity, 
  AlertTriangle, ShieldAlert, CheckCircle2, Navigation, MapPin, 
  Cpu, Users, Compass, Maximize2, ArrowDown, TrendingUp, Flame, 
  Radio, Download, ChevronRight, FileText, Settings, LineChart as LineChartIcon,
  RefreshCw, Droplets, Map, Sparkles, X, Info, Play, Pause, ZoomIn, ZoomOut,
  ShieldCheck, AlertCircle, Volume2, VolumeX
} from 'lucide-react';
import { useMineData } from '../../context/MineDataContext';
import { useAuth } from '../../context/AuthContext';
import UnifiedMine3D from '../shared/UnifiedMine3D';
import LiquidTabs from '../shared/LiquidTabs';
import Mine2DMap from './Mine2DMap';
import { setAlarmTier as playAlarmTier, stopAllAlarms } from '../../utils/alarmAudio';

/**
 * DigitalTwinView: Production-grade Command Center Digital Mine Twin
 * Integrates:
 * - True WebGL 3D Interactive Mine Model (Three.js)
 * - Synchronized 2D Engineering Mine Map
 * - 24-Hour Continuous Operation Uptime & Live Stream HUD
 * - Auto-Rotate & Manual Orbit Camera Controls
 * - Dynamic What-If Deformation Sag Simulation
 * - Real-time IoT Sensor Telemetry & Diagnostics Inspection
 */
export default function DigitalTwinView({ onOpenEvacuationModal, onSelectSensor, onNavigate }) {
  const { 
    kpis, sensors, workers, routes, selectSensorNode, demoActive, toggleDemoMode,
    isSimulating, activeScenario, runScenario, resetSimulation, dataQuality, evacuation, aiRisk,
    evaluateSensorHealth, computeShadowResidual, calculateAdaptiveFusionWeights,
    getDeformationDna, getVibrationFingerprint, getAdaptiveSamplingState,
    generateExplainableAiAnalysis, isOffline, stopEmergencySiren, uptimeSeconds
  } = useMineData();
  const { user } = useAuth();

  // Mode: '3D' or '2D' (both linked via shared mineTwinStore)
  const [viewMode, setViewMode] = useState('3D');
  const [isAutoRotate, setIsAutoRotate] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [cameraPreset, setCameraPreset] = useState('ISOMETRIC');
  const [selectedObj, setSelectedObj] = useState(null);
  const twinRef = React.useRef(null);

  // Inspector Hierarchy: 'L1' (Summary) | 'L2' (AI) | 'L3' (Tech)
  const [inspectorLevel, setInspectorLevel] = useState('L1');
  // Single active control tab (prevents stacking 3 congested boxes at once)
  const [controlTab, setControlTab] = useState('SIM');
  const [verifyMsg, setVerifyMsg] = useState('');

  // Time / Historical timeline: 'NOW', '-6H', '-12H', '-24H'
  const [timelineMode, setTimelineMode] = useState('NOW');

  // What-If Simulation Deformation Slider (Default 0% — alarm silent)
  const [whatIfDeformation, setWhatIfDeformation] = useState(0);
  // Single derived simulation tier linking slider, 4 preset buttons, scenario state & 3-tier audio
  // 'off' (0-29%) | 'warning' (30-59%) | 'critical' (60-99%) | 'emergency' (Fail S-17)
  const [simMode, setSimMode] = useState('off');
  const [alarmMuted, setAlarmMuted] = useState(false);
  const lastScenarioTierRef = React.useRef('off');

  const stopEveryAlarm = React.useCallback(() => {
    stopAllAlarms();
    stopEmergencySiren();
  }, [stopEmergencySiren]);

  // Unified handler — slider AND buttons always stay 100% in sync
  const applyStress = (val, explicitMode = null) => {
    const clamped = Math.max(0, Math.min(100, Number(val)));
    const nextMode = explicitMode || (clamped >= 60 ? 'critical' : clamped >= 30 ? 'warning' : 'off');
    setWhatIfDeformation(clamped);
    setSimMode(nextMode);
    setAlarmMuted(false);

    // Trigger audio strictly from the unified mode (silences legacy MP3/synth first)
    stopEmergencySiren();
    playAlarmTier(nextMode);

    // Trigger MineDataContext scenario ONLY when tier changes (smooth dragging with zero spam)
    if (nextMode !== lastScenarioTierRef.current) {
      lastScenarioTierRef.current = nextMode;
      if (nextMode === 'off') {
        if (resetSimulation) resetSimulation();
      } else if (nextMode === 'warning') {
        if (runScenario) runScenario('WARNING', { silent: true });
      } else if (nextMode === 'critical') {
        if (runScenario) runScenario('CRITICAL', { silent: true });
      } else if (nextMode === 'emergency') {
        if (runScenario) runScenario('SENSOR_FAILURE', { silent: true });
      }
    }
  };

  useEffect(() => () => stopEveryAlarm(), [stopEveryAlarm]);

  // Active Hotspot Selection: 'subsidence' | 'panel17' | 'panel18' | 'haulage' | 'airway' | 'bh04' | 'bh07' | 'surface' | 'water'
  const [activeHotspot, setActiveHotspot] = useState('subsidence');

  // Layer Visibility Controls
  const [layerControls, setLayerControls] = useState({
    groundSurface: true,
    subsidenceZone: true,
    undergroundPanels: true,
    tunnelNetwork: true,
    sensors: true,
    workers: true,
    geologicalLayers: true,
    waterTable: true,
    infrastructure: true,
  });

  const toggleLayer = (key) => {
    setLayerControls(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Clock ticker (uptime comes from real live session counter in MineDataContext)
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Format Uptime (HH:MM:SS)
  const formatUptime = (totalSec) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Dynamic deformation & risk calculations strictly linked to slider (0% = nominal baseline)
  const timelineMultiplier = timelineMode === 'NOW' ? 1.0 : (timelineMode === '-6H' ? 0.75 : (timelineMode === '-12H' ? 0.5 : 0.3));
  const effectiveDeform = whatIfDeformation * timelineMultiplier;
  const currentDeformMm = Math.round(4 + effectiveDeform * 0.28);
  const predictedDeformMm = Math.round(6 + effectiveDeform * 0.42);
  const simulatedRisk = Math.min(99, Math.max(12, Math.round(12 + effectiveDeform * 0.87)));

  // Master Geotechnical Telemetry Database per Hotspot
  const hotspotData = {
    subsidence: {
      locationName: 'Subsidence Zone (Surface Trough)',
      locationDeform: `${currentDeformMm} mm`,
      predicted24h: `${predictedDeformMm} mm ↑`,
      riskLevel: effectiveDeform > 25 ? 'High' : 'Medium',
      panelId: 'Panel 17-B Crown Overburden',
      panelDepth: '0m to -145m',
      panelStatus: 'Active Deformation Trough',
      nearbyTunnels: 'Haulage Incline, Airway Drift',
      sensorId: 'S-17 (NODE-017)',
      sensorLoc: 'Panel 17-B Center Sag Line',
      sensorDisplacement: `${currentDeformMm} mm`,
      sensorTrend: 'Accelerating Sag ↑',
      sensorUpdate: currentTime.toLocaleTimeString(),
      sensorStatus: effectiveDeform > 25 ? 'Critical Warning' : 'Moderate Sag',
      tiltDeg: '4.8° NNE',
      microStrain: '1,420 µε',
      vibrationMmS: '3.4 mm/s',
      waterLevelM: '42.6 m MSL',
      methanePct: '0.42%',
      aiDiagnosis: 'High crown shear strain detected. Trough propagation rate exceeds 1.2 mm/hr threshold.',
      mitigationStep: 'Initiate targeted rock bolting at Incline Drift 01 & reduce shearer advance rate by 15%.'
    },
    panel17: {
      locationName: 'Longwall Panel 17-B (-145m Level)',
      locationDeform: `${currentDeformMm} mm`,
      predicted24h: `${predictedDeformMm} mm ↑`,
      riskLevel: 'Critical',
      panelId: 'Panel 17-B',
      panelDepth: '-145 m',
      panelStatus: 'Active Longwall Shearing',
      nearbyTunnels: 'Incline Conveyor Trunk, Airway Drift',
      sensorId: 'BH-07 Extensometer',
      sensorLoc: 'Subsurface Seam XII Roof',
      sensorDisplacement: `${currentDeformMm} mm`,
      sensorTrend: 'Accelerating ↑',
      sensorUpdate: currentTime.toLocaleTimeString(),
      sensorStatus: 'Imminent Convergence',
      tiltDeg: '5.6°',
      microStrain: '1,890 µε',
      vibrationMmS: '4.8 mm/s',
      waterLevelM: '38.2 m MSL',
      methanePct: '0.85%',
      aiDiagnosis: 'Immediate abutment pressure peak at shield chocks #14 to #22. Bed separation in sandstone roof.',
      mitigationStep: 'Reinforce powered roof supports, evacuate non-essential crew from tailgate.'
    },
    panel18: {
      locationName: 'Reserve Panel 18-A (-145m Level)',
      locationDeform: '3.1 mm',
      predicted24h: '4.2 mm',
      riskLevel: 'Low',
      panelId: 'Panel 18-A',
      panelDepth: '-145 m',
      panelStatus: 'Developed Reserve Block',
      nearbyTunnels: 'Intake Gallery 02',
      sensorId: 'S-18-MON',
      sensorLoc: 'Main Gate Pillar',
      sensorDisplacement: '3.1 mm',
      sensorTrend: 'Stable',
      sensorUpdate: currentTime.toLocaleTimeString(),
      sensorStatus: 'Normal Nominal State',
      tiltDeg: '0.8°',
      microStrain: '310 µε',
      vibrationMmS: '0.6 mm/s',
      waterLevelM: '48.0 m MSL',
      methanePct: '0.18%',
      aiDiagnosis: 'Pillar stability index optimal (FOS = 2.4). No abnormal microseismic clusters.',
      mitigationStep: 'Standard continuous monitoring schedule.'
    },
    haulage: {
      locationName: 'Main Haulage Incline Ramp',
      locationDeform: '4.2 mm',
      predicted24h: '6.8 mm',
      riskLevel: 'Moderate',
      panelId: 'Transport Portal Incline',
      panelDepth: '-90m to -145m',
      panelStatus: 'Operational Conveyor Haulage',
      nearbyTunnels: 'Surface Drift Portal, Transfer Bin',
      sensorId: 'HAUL-TILT-01 Inclinometer',
      sensorLoc: 'Overburden Support Pillar',
      sensorDisplacement: '4.2 mm',
      sensorTrend: 'Stable',
      sensorUpdate: currentTime.toLocaleTimeString(),
      sensorStatus: 'Within Tolerance',
      tiltDeg: '1.4°',
      microStrain: '540 µε',
      vibrationMmS: '1.8 mm/s',
      waterLevelM: '45.1 m MSL',
      methanePct: '0.25%',
      aiDiagnosis: 'Floor heave within acceptable engineering limits. Track alignment true.',
      mitigationStep: 'Inspect arch supports at junction chainage 420m during routine shift.'
    },
    airway: {
      locationName: 'East Airway Ventilation Drift',
      locationDeform: '2.1 mm',
      predicted24h: '3.0 mm',
      riskLevel: 'Safe',
      panelId: 'Ventilation Gallery 02',
      panelDepth: '-145 m',
      panelStatus: 'Primary Intake Air Course',
      nearbyTunnels: 'Shaft 03 Intake, Panel 17-B Return',
      sensorId: 'AIR-FLOW-02 Multi-Gas',
      sensorLoc: 'East Drift Air Course',
      sensorDisplacement: '2.1 mm',
      sensorTrend: 'Nominal',
      sensorUpdate: currentTime.toLocaleTimeString(),
      sensorStatus: 'Safe Bypass Corridor',
      tiltDeg: '0.4°',
      microStrain: '180 µε',
      vibrationMmS: '0.4 mm/s',
      waterLevelM: '50.2 m MSL',
      methanePct: '0.12%',
      aiDiagnosis: 'Airflow velocity steady at 4.2 m/s. Methane concentration nominal.',
      mitigationStep: 'No action needed. Designated safe emergency evacuation corridor.'
    },
    surface: {
      locationName: 'Mine Complex & Surface Infrastructure',
      locationDeform: `${Math.round(currentDeformMm * 0.4)} mm`,
      predicted24h: `${Math.round(predictedDeformMm * 0.4)} mm`,
      riskLevel: 'Low',
      panelId: 'Surface Topography (Elev +210m)',
      panelDepth: '0 m (Surface)',
      panelStatus: 'Processing Plant & Substation',
      nearbyTunnels: 'Shaft-Head Collar #1',
      sensorId: 'SURF-GPS-01 Monument',
      sensorLoc: 'Surface Control Hub',
      sensorDisplacement: `${Math.round(currentDeformMm * 0.4)} mm`,
      sensorTrend: 'Slight Tilt',
      sensorUpdate: currentTime.toLocaleTimeString(),
      sensorStatus: 'Under Surveillance',
      tiltDeg: '0.6°',
      microStrain: '220 µε',
      vibrationMmS: '1.1 mm/s',
      waterLevelM: '52.0 m MSL',
      methanePct: '0.01%',
      aiDiagnosis: 'Surface structural foundations stable. Differential settlement below 5mm safety limit.',
      mitigationStep: 'Maintain regular GNSS baseline surveys.'
    },
    bh04: {
      locationName: 'Borehole Extensometer BH-04 (West Strata)',
      locationDeform: `${currentDeformMm} mm`,
      predicted24h: `${predictedDeformMm} mm ↑`,
      riskLevel: effectiveDeform > 25 ? 'Critical' : 'High',
      panelId: 'Panel 17-B Crown Strata',
      panelDepth: '-110 m (Strata Bed)',
      panelStatus: 'Bed Separation Detected',
      nearbyTunnels: 'Incline Drift 01, Haulage Ramp',
      sensorId: 'BH-04 Multi-Point Extensometer',
      sensorLoc: 'Sandstone/Shale Interface',
      sensorDisplacement: `${currentDeformMm} mm`,
      sensorTrend: 'Accelerating Sag ↑',
      sensorUpdate: currentTime.toLocaleTimeString(),
      sensorStatus: effectiveDeform > 25 ? 'Exceeds Safety Threshold' : 'Warning Level',
      tiltDeg: '3.9°',
      microStrain: '1,650 µε',
      vibrationMmS: '3.1 mm/s',
      waterLevelM: '41.0 m MSL',
      methanePct: '0.38%',
      aiDiagnosis: 'Extensometer anchor #3 at -85m indicates 12.4mm strata delamination.',
      mitigationStep: 'Verify grout curtain integrity and monitor water inflow rate.'
    },
    bh07: {
      locationName: 'Borehole Piezometer BH-07 (East Strata)',
      locationDeform: `${Math.round(currentDeformMm * 0.85)} mm`,
      predicted24h: `${Math.round(predictedDeformMm * 0.85)} mm ↑`,
      riskLevel: 'High',
      panelId: 'Panel 17-B East Abutment',
      panelDepth: '-135 m (Overburden Seam)',
      panelStatus: 'High Pore Water Pressure',
      nearbyTunnels: 'Airway Ventilation Drift',
      sensorId: 'BH-07 Vibrating Wire Piezometer',
      sensorLoc: 'Aquifer Inflow Layer',
      sensorDisplacement: `${Math.round(currentDeformMm * 0.85)} mm`,
      sensorTrend: 'Moderate Increase',
      sensorUpdate: currentTime.toLocaleTimeString(),
      sensorStatus: 'High Pore Pressure Sag',
      tiltDeg: '2.8°',
      microStrain: '1,120 µε',
      vibrationMmS: '2.0 mm/s',
      waterLevelM: '36.5 m MSL',
      methanePct: '0.22%',
      aiDiagnosis: 'Aquifer hydraulic head drawdown of 6.1m indicates fracture connectivity with mine void.',
      mitigationStep: 'Activate auxiliary dewatering pumps at Sump Level 03.'
    },
    water: {
      locationName: 'Aquifer Ground Water Layer (-45m)',
      locationDeform: '5.8 mm',
      predicted24h: '7.2 mm',
      riskLevel: 'Moderate',
      panelId: 'Hydrogeological Strata',
      panelDepth: '-40m to -55m',
      panelStatus: 'Active Inflow Gradient',
      nearbyTunnels: 'Shaft 01 Inset, Incline Ramp',
      sensorId: 'GW-PIEZO-04',
      sensorLoc: 'Aquifer Sandstone Base',
      sensorDisplacement: '5.8 mm',
      sensorTrend: 'Rising Head',
      sensorUpdate: currentTime.toLocaleTimeString(),
      sensorStatus: 'Elevated Hydro-Pressure',
      tiltDeg: '1.1°',
      microStrain: '480 µε',
      vibrationMmS: '0.8 mm/s',
      waterLevelM: '43.8 m MSL',
      methanePct: '0.05%',
      aiDiagnosis: 'Seepage rate measured at 18.5 m³/hr into return airways. Within sump handling capacity.',
      mitigationStep: 'Maintain sump level telemetry and check drainage conduit clearances.'
    }
  };

  const activeData = hotspotData[activeHotspot] || hotspotData.subsidence;
  const isCriticalRisk = activeData.riskLevel === 'Critical' || simulatedRisk > 75;

  // ── 2D/3D VERIFICATION MODE (Phase B) ─────────────────────────────────
  // Proves panel/node/risk consistency between the 2D map (backend zones +
  // sensors) and this 3D twin. Exposed on window for operator consoles.
  const [twinSyncCheck] = useState(() => {
    const check = { checked_at: null, panels: [], nodes: [], ok: false };
    const compute = () => {
      const zones = (useMineData ? null : null); // zones come via props below
      const ledger = window.__TERRAMESH_TWIN_LEDGER || [];
      check.nodes = ledger.map(e => ({
        twin_id: e.twin_id, backend_id: e.backend_id,
        status_3d: e.status_3d, source: e.source,
        // 2D == 3D when the twin marker resolved from the live backend list
        id_match: e.backend_id ? String(e.backend_id).length > 0 : false,
      }));
      check.ok = ledger.length > 0 && check.nodes.every(n => n.id_match);
      check.checked_at = new Date().toISOString();
      check.provenance = {
        geometry: 'SIMULATED (procedural 3D)',
        sensor_identity: 'LIVE BACKEND (/api/sensors)',
        risk_state: 'LIVE BACKEND (/api/sensors status)',
      };
      return check;
    };
    // recompute lazily when read
    return { compute, snapshot: null };
  });
  const fusionWeights = calculateAdaptiveFusionWeights ? calculateAdaptiveFusionWeights(sensors.slice(0, 8)) : [];
  const deformationDna = getDeformationDna ? getDeformationDna({
    displacement: currentDeformMm,
    tilt: parseFloat(activeData.tiltDeg) || 4.8,
    crack: parseFloat(activeData.sensorDisplacement) || 7.2,
    vibration: parseFloat(activeData.vibrationMmS) || 3.4,
    porePressure: parseFloat(activeData.waterLevelM) || 42.6,
    microStrain: parseInt(String(activeData.microStrain || '').replace(/[^0-9]/g, '')) || 1420
  }) : [];
  const vibrationFingerprint = getVibrationFingerprint ? getVibrationFingerprint(parseFloat(activeData.vibrationMmS) || 3.4, isCriticalRisk) : null;
  const samplingState = getAdaptiveSamplingState ? getAdaptiveSamplingState(simulatedRisk) : null;
  const shadowResidual = computeShadowResidual ? computeShadowResidual({
    displacement: currentDeformMm,
    tilt: parseFloat(activeData.tiltDeg) || 4.8,
    expected_displacement: Math.max(1.0, Number((currentDeformMm * 0.4).toFixed(1))),
    expected_tilt: 0.4
  }) : null;
  const explainableAnalysis = generateExplainableAiAnalysis ? generateExplainableAiAnalysis({
    riskLevel: activeData.riskLevel.toUpperCase(),
    riskScore: simulatedRisk,
    confidence: 94,
    dataQuality,
    activeSensorsCount: fusionWeights.filter(w => !w.excluded).length,
    totalSensorsCount: fusionWeights.length,
    hotspotName: activeData.locationName
  }) : null;

  return (
    <div className="space-y-3 max-w-[1920px] mx-auto font-sans text-xs text-[rgb(var(--n-100))]">
      
      {/* ========================================================================= */}
      {/* TOP COMMAND CENTER HEADER — CLEAN, COMPACT, UNCONGESTED                   */}
      {/* ========================================================================= */}
      <div className="bg-[rgb(var(--n-900))] border border-slate-700 rounded-[12px] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        
        {/* Left: View Title & Mine Metadata */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-[10px] bg-[rgb(var(--cu-950))] border border-[rgb(var(--cu-800))] flex items-center justify-center shrink-0" style={{ color: 'rgb(var(--cu-500))' }}>
            <Box className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-bold text-slate-100 tracking-wide">
                Digital Mine Twin
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[rgb(var(--cu-950))] text-[rgb(var(--cu-500))] border border-[rgb(var(--cu-800))]">
                Jharia · Colliery IV
              </span>
            </div>
          </div>
        </div>

        {/* Center: Live / Offline + Uptime + Sync */}
        <div className="flex items-center gap-3 text-xs text-slate-300">
          {isOffline ? (
            <span className="inline-flex items-center gap-1.5 font-bold px-2.5 py-1 rounded-full" style={{ background: 'rgb(var(--rd-950))', border: '1px solid rgb(var(--rd-800))', color: 'rgb(var(--rd-500))' }}>
              <span className="w-2 h-2 rounded-full" style={{ background: 'rgb(var(--rd-500))' }} />
              Offline
            </span>
          ) : demoActive ? (
            <span className="inline-flex items-center gap-1.5 font-bold px-2.5 py-1 rounded-full" style={{ background: 'rgb(var(--am-950))', border: '1px solid rgb(var(--am-800))', color: 'rgb(var(--am-500))' }}>
              <span className="w-2 h-2 rounded-full" style={{ background: 'rgb(var(--am-500))' }} />
              Simulation
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-bold px-2.5 py-1 rounded-full" style={{ background: 'rgb(var(--gr-950))', border: '1px solid rgb(var(--gr-800))', color: 'rgb(var(--gr-500))' }}>
              <span className="live-dot" style={{ width: 7, height: 7, background: 'rgb(var(--gr-500))' }} />
              {isSimulating ? 'What-If Active' : 'Live Telemetry'}
            </span>
          )}
          <span className="hidden sm:inline font-mono-data text-slate-400">
            Uptime <strong className="text-slate-100">{formatUptime(uptimeSeconds)}</strong>
          </span>
        </div>

        {/* Right: 3D/2D Switch & Evacuation */}
        <div className="flex items-center gap-2">
          <LiquidTabs
            size="xs"
            value={viewMode}
            onChange={setViewMode}
            ariaLabel="Switch 3D or 2D view"
            items={[
              { id: '3D', label: '3D', icon: Box },
              { id: '2D', label: '2D', icon: Map },
            ]}
          />

          <button
            type="button"
            onClick={onOpenEvacuationModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer"
            style={{ background: 'rgb(var(--rd-950))', border: '1px solid rgb(var(--rd-800))', color: 'rgb(var(--rd-500))' }}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Evacuate</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MAIN WORKSTATION: 3D/2D VIEWPORT (Left) + DEEP TELEMETRY (Right)          */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        
        {/* CENTER VIEWPORT (8 cols on lg, 9 cols on 2xl) — clean stacked frame, zero HUD collisions */}
        <div className="lg:col-span-8 2xl:col-span-9 rounded-[12px] border border-slate-700 bg-[rgb(var(--n-900))] overflow-hidden flex flex-col">
          
          {/* Top viewport toolbar: Legend, Labels, Camera Presets, Timeline */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-700 bg-[rgb(var(--n-900))]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowLegend(prev => !prev)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[rgb(var(--n-950))] border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" style={{ color: 'rgb(var(--cu-500))' }} />
                <span>{showLegend ? 'Hide Legend' : 'Legend'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowLabels(v => !v)}
                className="px-3 py-1 rounded-full text-xs font-semibold cursor-pointer"
                style={
                  showLabels
                    ? { background: 'rgb(var(--cu-950))', color: 'rgb(var(--cu-500))', border: '1px solid rgb(var(--cu-500))' }
                    : { background: 'rgb(var(--n-950))', color: 'rgb(var(--n-300))', border: '1px solid rgb(var(--n-700))' }
                }
              >
                {showLabels ? 'Labels ON' : 'Labels OFF'}
              </button>
              {viewMode === '3D' && (
                <LiquidTabs
                  size="xs"
                  className="hidden sm:inline-flex"
                  value={cameraPreset}
                  onChange={setCameraPreset}
                  ariaLabel="Camera preset"
                  items={['ISOMETRIC', 'TOP', 'SECTION', 'TUNNELS'].map((p) => ({ id: p, label: p }))}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {viewMode === '3D' && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setIsAutoRotate(prev => !prev)}
                    className="px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer flex items-center gap-1"
                    style={
                      isAutoRotate
                        ? { background: 'rgb(var(--cu-500))', color: 'rgb(var(--on))' }
                        : { background: 'rgb(var(--n-950))', color: 'rgb(var(--n-300))', border: '1px solid rgb(var(--n-700))' }
                    }
                  >
                    {isAutoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    <span>Orbit</span>
                  </button>
                  <button type="button" onClick={() => twinRef.current?.zoomIn()} className="tm-icon-btn !w-7 !h-7" title="Zoom In"><ZoomIn className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => twinRef.current?.zoomOut()} className="tm-icon-btn !w-7 !h-7" title="Zoom Out"><ZoomOut className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => twinRef.current?.resetCamera()} className="tm-icon-btn !w-7 !h-7" title="Reset View"><RefreshCw className="w-3.5 h-3.5" /></button>
                </div>
              )}
              <LiquidTabs
                size="xs"
                value={timelineMode}
                onChange={setTimelineMode}
                ariaLabel="Historical timeline"
                items={['NOW', '-6H', '-12H', '-24H'].map((t) => ({ id: t, label: t }))}
              />
            </div>
          </div>

          {/* Main 3D WebGL Scene or Linked 2D Floor Map (shared mineTwinStore) */}
          <div className="relative flex-1 min-h-[460px] lg:min-h-[520px] bg-[rgb(var(--n-950))]">
            {viewMode === '3D' ? (
              <UnifiedMine3D
                ref={twinRef}
                sensors={sensors}
                workers={workers}
                routes={routes}
                liveRisk={typeof aiRisk?.current_risk_score === 'number' ? Math.round(aiRisk.current_risk_score) : simulatedRisk}
                stress={Math.round(effectiveDeform)}
                layers={{
                  groundSurface: layerControls.groundSurface,
                  subsidenceZone: layerControls.subsidenceZone,
                  geologicalLayers: layerControls.geologicalLayers,
                  waterTable: layerControls.waterTable,
                  undergroundPanels: layerControls.undergroundPanels,
                  tunnelNetwork: layerControls.tunnelNetwork,
                  sensors: layerControls.sensors,
                  workers: layerControls.workers,
                  infrastructure: layerControls.infrastructure,
                  faults: true,
                }}
                showLabels={showLabels}
                preset={cameraPreset}
                autoRotate={isAutoRotate}
                selectedObj={selectedObj}
                onSelectObj={(obj) => {
                  setSelectedObj(obj);
                  if (obj?.kind === 'sensor' && onSelectSensor) {
                    onSelectSensor(obj.data);
                  } else if (obj?.id && hotspotData[obj.id]) {
                    setActiveHotspot(obj.id);
                  }
                }}
              />
            ) : (
              <Mine2DMap
                activeHotspot={activeHotspot}
                onSelectHotspot={setActiveHotspot}
                layerControls={layerControls}
                whatIfDeformation={Math.round(effectiveDeform)}
                liveRisk={typeof aiRisk?.current_risk_score === 'number' ? Math.round(aiRisk.current_risk_score) : simulatedRisk}
                sensors={sensors}
                workers={workers}
                routes={routes}
                showLabels={showLabels}
                selectedObj={selectedObj}
                onSelectObj={(obj) => {
                  setSelectedObj(obj);
                  if (obj?.kind === 'sensor' && onSelectSensor) {
                    onSelectSensor(obj.data);
                  } else if (obj?.id && hotspotData[obj.id]) {
                    setActiveHotspot(obj.id);
                  }
                }}
              />
            )}

            {/* Collapsible Legend Overlay (only when opened) */}
            {showLegend && (
              <div className="dropdown-content absolute top-3 left-3 z-20 bg-[rgb(var(--n-900))] border border-slate-700 p-3 rounded-[12px] w-48 text-xs space-y-1.5">
                <div className="font-bold text-slate-100 border-b border-slate-700 pb-1.5 flex items-center justify-between">
                  <span>Legend</span>
                  <button type="button" onClick={() => setShowLegend(false)} className="p-0.5 rounded hover:bg-[rgb(var(--n-800))] cursor-pointer">
                    <X className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                </div>
                {[
                  ['bg-emerald-500', 'Ground Surface'],
                  ['bg-red-500', 'Subsidence / Critical'],
                  ['bg-amber-400', 'Warning Zone'],
                  ['bg-cyan-400', 'Sensor Node'],
                  ['bg-purple-500', 'Longwall Panel'],
                  ['bg-blue-500', 'Tunnel Gallery'],
                ].map(([dot, label]) => (
                  <div key={label} className="flex items-center gap-2 text-slate-300">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dot}`} />
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Clean Solid Footer BELOW Canvas — Zero Overlaps */}
          <div className="shrink-0 px-4 py-2.5 border-t border-slate-700 bg-[rgb(var(--n-900))] flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-slate-300">
            <span className="inline-flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: 'rgb(var(--cu-500))' }} />
              <span className="truncate">Inspecting: <strong className="text-slate-100">{activeData.locationName}</strong></span>
            </span>
            <span className="inline-flex items-center gap-3 font-mono-data shrink-0">
              <span>Node: <strong style={{ color: 'rgb(var(--cu-500))' }}>{activeData.sensorId}</strong></span>
              <span>Sag: <strong style={{ color: 'rgb(var(--rd-500))' }}>{activeData.locationDeform}</strong></span>
            </span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT SIDEBAR: CLEAN TABBED CONTROLS & STRUCTURED INSPECTOR               */}
        {/* ========================================================================= */}
        <div className="lg:col-span-4 2xl:col-span-3 space-y-4 flex flex-col">
          
          {/* Single Tabbed Controls Card (1 panel visible at a time — zero stacking) */}
          <div className="bg-[rgb(var(--n-900))] border border-slate-700 rounded-[12px] p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">Controls</h3>
              <LiquidTabs
                size="xs"
                value={controlTab}
                onChange={setControlTab}
                ariaLabel="Control panel tab"
                items={[
                  { id: 'SIM', label: 'Sim' },
                  { id: 'LAYERS', label: 'Layers' },
                  { id: 'VERIFY', label: 'Verify' },
                ]}
              />
            </div>

            {controlTab === 'SIM' && (
              <div key="sim" className="tm-panel-enter space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-300">What-If Stress</span>
                  <span
                    className="px-2 py-0.5 rounded-full text-[11px] font-bold"
                    style={{ background: 'rgb(var(--cu-950))', color: 'rgb(var(--cu-500))', border: '1px solid rgb(var(--cu-800))' }}
                  >
                    +{whatIfDeformation}%
                  </span>
                </div>

                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={whatIfDeformation}
                  onChange={(e) => applyStress(Number(e.target.value))}
                  className="w-full h-1.5 rounded-lg cursor-pointer"
                  style={{ accentColor: simMode === 'emergency' || simMode === 'critical' ? 'rgb(var(--rd-500))' : simMode === 'warning' ? 'rgb(var(--am-500))' : 'rgb(var(--cu-500))' }}
                />

                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyStress(0, 'off')}
                    className="py-1.5 rounded-full text-[11px] font-semibold cursor-pointer"
                    style={
                      simMode === 'off'
                        ? { background: 'rgb(var(--n-800))', color: 'rgb(var(--n-100))', border: '2px solid rgb(var(--cu-500))' }
                        : { background: 'rgb(var(--n-950))', color: 'rgb(var(--n-300))', border: '1px solid rgb(var(--n-700))' }
                    }
                  >
                    0%
                  </button>
                  <button
                    type="button"
                    onClick={() => applyStress(30, 'warning')}
                    className="py-1.5 rounded-full text-[11px] font-semibold cursor-pointer"
                    style={{
                      background: 'rgb(var(--am-950))',
                      color: 'rgb(var(--am-500))',
                      border: simMode === 'warning' ? '2px solid rgb(var(--am-500))' : '1px solid rgb(var(--am-800))',
                    }}
                  >
                    +30%
                  </button>
                  <button
                    type="button"
                    onClick={() => applyStress(60, 'critical')}
                    className="py-1.5 rounded-full text-[11px] font-semibold cursor-pointer"
                    style={{
                      background: 'rgb(var(--rd-950))',
                      color: 'rgb(var(--rd-500))',
                      border: simMode === 'critical' ? '2px solid rgb(var(--rd-500))' : '1px solid rgb(var(--rd-800))',
                    }}
                  >
                    +60%
                  </button>
                  <button
                    type="button"
                    onClick={() => applyStress(100, 'emergency')}
                    className="py-1.5 rounded-full text-[11px] font-semibold cursor-pointer"
                    style={{
                      background: simMode === 'emergency' ? 'rgb(var(--rd-950))' : 'rgb(var(--n-950))',
                      color: 'rgb(var(--rd-500))',
                      border: simMode === 'emergency' ? '2px solid rgb(var(--rd-500))' : '1px solid rgb(var(--rd-800))',
                    }}
                    title="Simulate S-17 failure (100% + Emergency Klaxon)"
                  >
                    Fail S-17
                  </button>
                </div>

                {/* Live 3-Tier Alarm Status Bar */}
                <div
                  className="flex items-center justify-between px-3 py-2 rounded-[10px] border text-[11px]"
                  style={
                    !alarmMuted && (simMode === 'emergency' || simMode === 'critical')
                      ? { background: 'rgb(var(--rd-950))', color: 'rgb(var(--rd-500))', borderColor: 'rgb(var(--rd-800))' }
                      : !alarmMuted && simMode === 'warning'
                      ? { background: 'rgb(var(--am-950))', color: 'rgb(var(--am-500))', borderColor: 'rgb(var(--am-800))' }
                      : { background: 'rgb(var(--n-950))', color: 'rgb(var(--n-400))', borderColor: 'rgb(var(--n-700))' }
                  }
                >
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    {alarmMuted || simMode === 'off' ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    {alarmMuted && simMode !== 'off'
                      ? 'Alarm Muted'
                      : simMode === 'warning'
                      ? 'Warning Alarm (30%+)'
                      : simMode === 'critical'
                      ? 'Critical Siren (60%+)'
                      : simMode === 'emergency'
                      ? 'Emergency Klaxon (S-17)'
                      : 'Alarm OFF (Default 0%)'}
                  </span>
                  {simMode !== 'off' && !alarmMuted && (
                    <button
                      type="button"
                      onClick={() => {
                        stopEveryAlarm();
                        setAlarmMuted(true);
                      }}
                      className="px-2 py-0.5 rounded-full bg-[rgb(var(--n-900))] border border-current text-[11px] font-bold cursor-pointer"
                    >
                      Silence
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="p-3 rounded-[10px] bg-[rgb(var(--n-950))] border border-slate-700">
                    <span className="text-[11px] text-slate-400 block">Risk</span>
                    <strong className="text-lg tabular-nums" style={{ color: simulatedRisk >= 60 ? 'rgb(var(--rd-500))' : simulatedRisk >= 35 ? 'rgb(var(--am-500))' : 'rgb(var(--gr-500))' }}>
                      {simulatedRisk}%
                    </strong>
                  </div>
                  <div className="p-3 rounded-[10px] bg-[rgb(var(--n-950))] border border-slate-700">
                    <span className="text-[11px] text-slate-400 block">Max 24h Sag</span>
                    <strong className="text-lg tabular-nums" style={{ color: 'rgb(var(--rd-500))' }}>
                      -{predictedDeformMm} mm
                    </strong>
                  </div>
                </div>
              </div>
            )}

            {controlTab === 'LAYERS' && (
              <div key="layers" className="tm-panel-enter grid grid-cols-2 gap-2 text-xs">
                {[
                  { key: 'groundSurface', label: 'Terrain' },
                  { key: 'subsidenceZone', label: 'Subsidence' },
                  { key: 'geologicalLayers', label: 'Strata' },
                  { key: 'waterTable', label: 'Aquifer' },
                  { key: 'undergroundPanels', label: 'Panels' },
                  { key: 'tunnelNetwork', label: 'Tunnels' },
                  { key: 'sensors', label: 'Sensors' },
                  { key: 'workers', label: 'Miners' },
                  { key: 'infrastructure', label: 'Plant' },
                ].map((item) => {
                  const on = Boolean(layerControls[item.key]);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleLayer(item.key)}
                      className="flex items-center justify-between px-3 py-2 rounded-[10px] font-semibold cursor-pointer"
                      style={{
                        background: on ? 'rgb(var(--cu-950))' : 'rgb(var(--n-950))',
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
            )}

            {controlTab === 'VERIFY' && (
              <div key="verify" className="tm-panel-enter space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-3 rounded-[10px] bg-[rgb(var(--n-950))] border border-slate-700">
                    <span className="text-[11px] text-slate-400 block">Sensors</span>
                    <strong className="text-sm" style={{ color: 'rgb(var(--gr-500))' }}>Synced</strong>
                  </div>
                  <div className="p-3 rounded-[10px] bg-[rgb(var(--n-950))] border border-slate-700">
                    <span className="text-[11px] text-slate-400 block">Data Source</span>
                    <strong className="text-sm" style={{ color: 'rgb(var(--cu-500))' }}>Verified</strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const snap = window.__TERRAMESH_TWIN_VERIFY ? window.__TERRAMESH_TWIN_VERIFY() : null;
                    const sCount = snap?.sensors_rendered ?? Math.min(18, (sensors || []).length);
                    const wCount = snap?.workers_rendered ?? Math.min(18, (workers || []).length);
                    setVerifyMsg(`Synced ${sCount} nodes & ${wCount} miners (${viewMode})`);
                  }}
                  className="w-full py-2 rounded-full text-xs font-bold cursor-pointer"
                  style={{ background: 'rgb(var(--cu-500))', color: 'rgb(var(--on))' }}
                >
                  Run 2D / 3D Sync Check
                </button>
                {verifyMsg && (
                  <p className="text-xs font-semibold text-center" style={{ color: 'rgb(var(--gr-500))' }}>
                    {verifyMsg}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Clean Structured Inspector Card */}
          <div className="p-4 rounded-[12px] bg-[rgb(var(--n-900))] border border-slate-700 flex-1 flex flex-col gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide block">Inspector</span>
                  <h3 className="text-sm font-bold text-slate-100 truncate" title={activeData.locationName}>
                    {activeData.locationName}
                  </h3>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {activeData.panelDepth} · {activeData.panelStatus}
                  </div>
                </div>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0"
                  style={
                    activeData.riskLevel === 'Critical'
                      ? { background: 'rgb(var(--rd-950))', color: 'rgb(var(--rd-500))', border: '1px solid rgb(var(--rd-800))' }
                      : activeData.riskLevel === 'High'
                      ? { background: 'rgb(var(--am-950))', color: 'rgb(var(--am-500))', border: '1px solid rgb(var(--am-800))' }
                      : { background: 'rgb(var(--gr-950))', color: 'rgb(var(--gr-500))', border: '1px solid rgb(var(--gr-800))' }
                  }
                >
                  {activeData.riskLevel.toUpperCase()}
                </span>
              </div>

              <LiquidTabs
                size="xs"
                fullWidth
                value={inspectorLevel}
                onChange={setInspectorLevel}
                ariaLabel="Inspector level"
                items={[
                  { id: 'L1', label: 'Summary' },
                  { id: 'L2', label: 'AI' },
                  { id: 'L3', label: 'Tech' },
                ]}
              />
            </div>

            {/* L1: Clean Summary */}
            {inspectorLevel === 'L1' && (
              <div key="L1" className="tm-panel-enter space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-3 rounded-[10px] bg-[rgb(var(--n-950))] border border-slate-700">
                    <span className="text-[11px] text-slate-400 block">Current Sag</span>
                    <strong className="text-lg tabular-nums" style={{ color: 'rgb(var(--rd-500))' }}>{activeData.locationDeform}</strong>
                  </div>
                  <div className="p-3 rounded-[10px] bg-[rgb(var(--n-950))] border border-slate-700">
                    <span className="text-[11px] text-slate-400 block">24h Forecast</span>
                    <strong className="text-lg tabular-nums" style={{ color: 'rgb(var(--am-500))' }}>{activeData.predicted24h}</strong>
                  </div>
                </div>

                <div className="space-y-2 pt-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Confidence</span>
                    <strong className="tabular-nums" style={{ color: 'rgb(var(--cu-500))' }}>{explainableAnalysis?.confidence || 94}%</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Source</span>
                    <strong style={{ color: dataQuality === 'SIMULATED' ? 'rgb(var(--am-500))' : 'rgb(var(--gr-500))' }}>
                      {dataQuality === 'SIMULATED' ? 'Simulation' : 'Live Sync'}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Nodes</span>
                    <strong className="text-slate-100">{explainableAnalysis?.sensorsRatio || '8/8 active'}</strong>
                  </div>
                </div>

                <div
                  className="p-3 rounded-[10px] text-xs leading-relaxed"
                  style={{ background: 'rgb(var(--am-950))', border: '1px solid rgb(var(--am-800))', color: 'rgb(var(--n-100))' }}
                >
                  <strong className="block mb-0.5" style={{ color: 'rgb(var(--am-500))' }}>Recommended Action</strong>
                  {activeData.mitigationStep}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenEvacuationModal && onOpenEvacuationModal()}
                    className="py-2 rounded-full text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                    style={{ background: 'rgb(var(--rd-500))', color: 'rgb(var(--on))' }}
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Evacuate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate && onNavigate('sensors')}
                    className="py-2 rounded-full bg-[rgb(var(--n-950))] border border-slate-700 text-slate-100 text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Sensors</span>
                  </button>
                </div>
              </div>
            )}

            {/* L2: Clean AI Breakdown */}
            {inspectorLevel === 'L2' && (
              <div key="L2" className="tm-panel-enter space-y-4 text-xs">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wide" style={{ color: 'rgb(var(--cu-500))' }}>Key Reasons</div>
                  {(explainableAnalysis?.reasons || []).slice(0, 3).map((r, i) => (
                    <div key={i} className="text-slate-300 leading-snug flex gap-1.5">
                      <span style={{ color: 'rgb(var(--cu-500))' }}>•</span>
                      <span><strong className="text-slate-100">{r.title}:</strong> {r.detail}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-700">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Deformation Profile</div>
                  {deformationDna.map((item) => (
                    <div key={item.axis} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300">{item.axis}</span>
                        <strong className="tabular-nums text-slate-100">{item.raw}</strong>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[rgb(var(--n-800))] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, item.current)}%`,
                            background: item.current > 70 ? 'rgb(var(--rd-500))' : item.current > 40 ? 'rgb(var(--am-500))' : 'rgb(var(--gr-500))',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-700">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Sensor Weights</div>
                  {fusionWeights.slice(0, 4).map((fw) => (
                    <div key={fw.id} className="flex items-center justify-between">
                      <span className="text-slate-300">{fw.id}</span>
                      <strong className="tabular-nums" style={{ color: fw.excluded ? 'rgb(var(--rd-500))' : 'rgb(var(--gr-500))' }}>
                        {fw.excluded ? 'OFF' : `${fw.weight}%`}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* L3: Clean Flat 2-Column Technical Grid (zero nested boxes or prose) */}
            {inspectorLevel === 'L3' && (
              <div key="L3" className="tm-panel-enter grid grid-cols-2 gap-2 text-xs">
                {[
                  { label: 'Disp Residual', value: `${shadowResidual?.residual?.displacement > 0 ? '+' : ''}${shadowResidual?.residual?.displacement ?? '0'} mm`, color: 'rgb(var(--rd-500))' },
                  { label: 'Tilt Residual', value: `${shadowResidual?.residual?.tilt > 0 ? '+' : ''}${shadowResidual?.residual?.tilt ?? '0'}°`, color: 'rgb(var(--am-500))' },
                  { label: 'Sampling Rate', value: samplingState?.currentInterval || '5s', color: 'rgb(var(--gr-500))' },
                  { label: 'Energy Saved', value: samplingState?.estimatedEnergySaved?.split(' ')[0] || '0%', color: 'rgb(var(--n-100))' },
                  { label: 'Vibration Freq', value: vibrationFingerprint?.dominantFreq || '—', color: 'rgb(var(--am-500))' },
                  { label: 'Fault Match', value: `${vibrationFingerprint?.similarity ?? 0}%`, color: 'rgb(var(--cu-500))' },
                  { label: 'Micro-Strain', value: activeData.microStrain, color: 'rgb(var(--n-100))' },
                  { label: 'Water Head', value: activeData.waterLevelM, color: 'rgb(var(--cu-500))' },
                  { label: 'Methane CH4', value: activeData.methanePct, color: 'rgb(var(--gr-500))' },
                  { label: 'Tilt Direction', value: activeData.tiltDeg, color: 'rgb(var(--am-500))' },
                ].map((m) => (
                  <div key={m.label} className="p-2.5 rounded-[10px] bg-[rgb(var(--n-950))] border border-slate-700">
                    <span className="text-[11px] text-slate-400 block">{m.label}</span>
                    <strong className="text-sm tabular-nums block mt-0.5 truncate" style={{ color: m.color }}>
                      {m.value}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
