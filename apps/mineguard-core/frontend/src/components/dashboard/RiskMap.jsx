import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import { 
  Maximize2, Minimize2, Layers, Eye, EyeOff, Navigation, 
  MapPin, Radio, Shield, AlertTriangle, RefreshCw, ZoomIn, ZoomOut, Compass,
  Mountain, Satellite, Map as MapIcon, Crosshair, Activity, Cpu
} from 'lucide-react';
import { 
  MINE_CENTER, MINE_BOUNDARIES,
  INFRASTRUCTURE_GEO 
} from '../../services/mockData';
import { useMineData } from '../../context/MineDataContext';
import { apiFetch } from '../../services/api';
import LiquidTabs from '../shared/LiquidTabs';

// Real Mining GIS Spatial Datasets (Jharia Coalfield Strata & Pit Geometry)
const MINE_PIT_BENCHES = [
  {
    name: 'Pit Bench 1 (RL +180m MSL)',
    elevation: '+180m',
    color: 'rgb(var(--cu-500))',
    dashArray: '5, 5',
    coords: [
      [23.7810, 86.4040],
      [23.7835, 86.4170],
      [23.7770, 86.4230],
      [23.7680, 86.4190],
      [23.7660, 86.4070],
      [23.7720, 86.4030],
      [23.7810, 86.4040]
    ]
  },
  {
    name: 'Pit Bench 2 (RL +140m MSL - Overburden Cut)',
    elevation: '+140m',
    color: 'rgb(var(--am-500))',
    dashArray: '4, 4',
    coords: [
      [23.7790, 86.4070],
      [23.7810, 86.4160],
      [23.7755, 86.4200],
      [23.7700, 86.4165],
      [23.7685, 86.4090],
      [23.7735, 86.4060],
      [23.7790, 86.4070]
    ]
  },
  {
    name: 'Pit Floor / Seam Cut (RL +90m MSL - Active Seam 14)',
    elevation: '+90m',
    color: 'rgb(var(--rd-500))',
    dashArray: '3, 3',
    coords: [
      [23.7770, 86.4100],
      [23.7790, 86.4150],
      [23.7740, 86.4180],
      [23.7710, 86.4140],
      [23.7730, 86.4090],
      [23.7770, 86.4100]
    ]
  }
];

const GEOLOGICAL_FAULTS = [
  {
    id: 'fault-f1',
    name: 'Damodar Main Boundary Fault F-1',
    type: 'Normal Fault (Dip 62° NE)',
    color: 'rgb(var(--rd-500))',
    weight: 3.5,
    coords: [
      [23.7860, 86.4000],
      [23.7820, 86.4100],
      [23.7760, 86.4200],
      [23.7700, 86.4280]
    ]
  },
  {
    id: 'fault-f3',
    name: 'Jharia South Shear Zone F-3',
    type: 'Strike-Slip Shear Plane',
    color: 'rgb(var(--am-500))',
    weight: 3,
    coords: [
      [23.7650, 86.4020],
      [23.7710, 86.4120],
      [23.7760, 86.4220],
      [23.7810, 86.4290]
    ]
  }
];

const UNDERGROUND_DRIFTS = [
  {
    name: 'Incline Drift 01 (Main Haulage Ramp)',
    color: 'rgb(var(--cu-500))',
    coords: [
      [23.7690, 86.4070],
      [23.7730, 86.4120],
      [23.7770, 86.4160]
    ]
  },
  {
    name: 'Intake Gallery & Man-Riding Drift 02',
    color: 'rgb(var(--gr-500))',
    coords: [
      [23.7670, 86.4120],
      [23.7720, 86.4150],
      [23.7750, 86.4180]
    ]
  },
  {
    name: 'Return Airway Gallery (Ventilation Exhaust)',
    color: 'rgb(var(--am-500))',
    coords: [
      [23.7780, 86.4080],
      [23.7750, 86.4140],
      [23.7710, 86.4190]
    ]
  }
];

export default function RiskMap({ onOpenEvacuationModal, onOpenDigitalTwin }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const basemapLayersRef = useRef({});
  const layerGroupsRef = useRef({
    boundary: null,
    benches: null,
    faults: null,
    drifts: null,
    zones: null,
    sensors: null,
    workers: null,
    routes: null,
    infrastructure: null,
    heatmap: null,
    grid: null,
    locatePin: null
  });

  const { config, alerts, zones, sensors, workers, evacuation, selectedSensor, selectSensorNode, selectedWorker, selectWorkerNode, selectedZone, selectZoneNode } = useMineData();

  // Auto-Focus Map ONLY when a genuinely NEW alert arrives (never on idle 30s sync / sensor refresh)
  const lastCenteredAlertIdRef = useRef(null);
  useEffect(() => {
    if (!alerts || alerts.length === 0) return;
    const latestAlert = alerts[0];
    const alertId = latestAlert?.id ?? latestAlert?.timestamp;
    if (lastCenteredAlertIdRef.current === null) {
      // Skip initial mount alert so map stays at clean overview zoom
      lastCenteredAlertIdRef.current = alertId;
      return;
    }
    if (alertId === lastCenteredAlertIdRef.current) return;
    lastCenteredAlertIdRef.current = alertId;

    if (!config?.general?.monitoring?.autoCenterOnAlert) return;
    if (latestAlert.severity === 'CRITICAL' || latestAlert.severity === 'WARNING') {
      let targetCoords = null;
      if (latestAlert.node_id) {
        const sensor = sensors.find(s => s.id === latestAlert.node_id);
        if (sensor && sensor.lat && sensor.lng) targetCoords = [sensor.lat, sensor.lng];
      }
      if (!targetCoords && latestAlert.zone) {
        const zoneSensors = sensors.filter(s => s.zone === latestAlert.zone);
        if (zoneSensors.length > 0) {
          const avgLat = zoneSensors.reduce((sum, s) => sum + s.lat, 0) / zoneSensors.length;
          const avgLng = zoneSensors.reduce((sum, s) => sum + s.lng, 0) / zoneSensors.length;
          targetCoords = [avgLat, avgLng];
        }
      }
      if (targetCoords && mapInstanceRef.current) {
        mapInstanceRef.current.flyTo(targetCoords, 17, { animate: true, duration: 1.1 });
      }
    }
  }, [alerts, config?.general?.monitoring?.autoCenterOnAlert, sensors]);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapStyle, setMapStyle] = useState('satellite'); // 'satellite' (default real mining view) | 'topo' | 'terrain' | 'osm'
  const [cursorGeo, setCursorGeo] = useState({
    lat: 23.7745,
    lng: 86.4120,
    utmE: '423,540m E',
    utmN: '2,628,420m N',
    elevation: '+178m MSL',
    seam: 'Seam 14 (Mahuda)'
  });

  const [layersVisible, setLayersVisible] = useState({
    sensors: true,
    workers: true,
    zones: true,
    routes: true,
    infrastructure: true,
    heatmap: true,
    benches: true,
    faults: true,
    drifts: true,
    grid: true
  });
  const [showLayerMenu, setShowLayerMenu] = useState(false);
  const layerMenuRef = useRef(null);

  useEffect(() => {
    if (!showLayerMenu) return;
    const handleOutside = (e) => {
      if (layerMenuRef.current && !layerMenuRef.current.contains(e.target)) {
        setShowLayerMenu(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setShowLayerMenu(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showLayerMenu]);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    // Base Leaflet instance
    const map = L.map(mapContainerRef.current, {
      center: MINE_CENTER,
      zoom: 15,
      zoomControl: false,
      attributionControl: false
    });

    mapInstanceRef.current = map;

    // Add Metric Scale Bar for Mining Surveying
    L.control.scale({
      position: 'bottomright',
      metric: true,
      imperial: false,
      maxWidth: 150
    }).addTo(map);

    // Track Cursor Coordinates for GIS HUD
    map.on('mousemove', (e) => {
      const lat = e.latlng.lat;
      const lng = e.latlng.lng;
      // Convert to simulated UTM 45N and elevation for Jharia
      const utmE = Math.round(400000 + (lng - 86.4) * 111000);
      const utmN = Math.round(2600000 + (lat - 23.7) * 111000);
      const elev = Math.round(185 - (lat - 23.77) * 450);
      
      setCursorGeo({
        lat: lat.toFixed(5),
        lng: lng.toFixed(5),
        utmE: `${utmE.toLocaleString()}m E`,
        utmN: `${utmN.toLocaleString()}m N`,
        elevation: `+${elev}m MSL`,
        seam: lat > 23.775 ? 'Seam 14 (Depillaring)' : 'Seam 12-A (Solid Coal)'
      });
    });

    // 1. REAL HIGH-RES SATELLITE TILE LAYER (Default Real Pit Imagery)
    // Jharia Coalfield Esri imagery ends at native zoom 18 (z19 returns "Map data not yet available" stub)
    const satTiles = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 20,
      maxNativeZoom: 18,
      attribution: 'Esri World Imagery High-Res Satellite'
    });

    // 2. GEOLOGICAL TOPO TILE LAYER (Contour Strata Relief — ends at native zoom 17 over Jharia)
    const topoTiles = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 20,
      maxNativeZoom: 17,
      attribution: 'Esri World Topographic Strata'
    });

    // 3. DARK TACTICAL GIS BASEMAP (Esri Dark Gray Canvas - 100% Free, No API Key, No Watermark)
    const darkBaseLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 20,
      maxNativeZoom: 16,
      attribution: 'Esri Dark Gray Tactical Basemap'
    });
    const darkRefLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 20,
      maxNativeZoom: 16,
      attribution: 'Esri'
    });
    const terrainTiles = L.layerGroup([darkBaseLayer, darkRefLayer]);

    // 4. OPEN STREET BASE
    const osmTiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: 'OpenStreetMap'
    });

    // Add default satellite tiles
    satTiles.addTo(map);
    basemapLayersRef.current = {
      satellite: satTiles,
      topo: topoTiles,
      terrain: terrainTiles,
      osm: osmTiles
    };

    // Initialize layer groups
    layerGroupsRef.current.grid = L.layerGroup().addTo(map);
    layerGroupsRef.current.boundary = L.layerGroup().addTo(map);
    layerGroupsRef.current.benches = L.layerGroup().addTo(map);
    layerGroupsRef.current.faults = L.layerGroup().addTo(map);
    layerGroupsRef.current.drifts = L.layerGroup().addTo(map);
    layerGroupsRef.current.zones = L.layerGroup().addTo(map);
    layerGroupsRef.current.heatmap = L.layerGroup().addTo(map);
    layerGroupsRef.current.infrastructure = L.layerGroup().addTo(map);
    layerGroupsRef.current.routes = L.layerGroup().addTo(map);
    
    // Initialize Marker Clusters for dense point data — smaller crisp badges
    const createClusterCustomIcon = (cluster, colorClass, shadowClass) => {
      const count = cluster.getChildCount();
      return L.divIcon({
        html: `<div class="w-7 h-7 rounded-full flex items-center justify-center font-bold text-[11px] text-[color:rgb(var(--on))] ${colorClass}">${count}</div>`,
        className: 'custom-cluster-icon',
        iconSize: L.point(28, 28, true),
      });
    };

    layerGroupsRef.current.sensors = L.markerClusterGroup({
      maxClusterRadius: 55,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      iconCreateFunction: (c) => createClusterCustomIcon(c, 'bg-[rgb(var(--cu-500))]', '')
    }).addTo(map);
    
    layerGroupsRef.current.workers = L.markerClusterGroup({
      maxClusterRadius: 65,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      iconCreateFunction: (c) => createClusterCustomIcon(c, 'bg-[rgb(var(--gr-500))]', '')
    }).addTo(map);

    // Non-clustered pinpoint overlay so located workers ALWAYS stand out right on top of clusters
    layerGroupsRef.current.locatePin = L.layerGroup().addTo(map);

    // Draw Mine Boundary
    L.polygon(MINE_BOUNDARIES, {
      color: 'rgb(var(--cu-500))',
      weight: 2.5,
      dashArray: '8, 4',
      fillColor: 'rgb(var(--cu-500))',
      fillOpacity: 0.08
    }).addTo(layerGroupsRef.current.boundary)
      .bindTooltip("<div class='font-mono font-bold text-xs text-cyan-300 bg-[rgb(var(--n-900))]/95 p-1.5 rounded shadow border border-cyan-500/40'>Engineering Safety Lease Boundary — Jharia Colliery (Area: 14.8 km²)</div>", { sticky: true });

    // Draw crisp Geological Mine Survey Grid Lines (clearly visible over satellite/topo/dark)
    const gridGroup = layerGroupsRef.current.grid;
    for (let lat = 23.7630; lat <= 23.7860; lat += 0.0025) {
      L.polyline([[lat, 86.3980], [lat, 86.4280]], {
        color: '#ffffff',
        weight: 1,
        opacity: 0.45,
        dashArray: '4, 6'
      }).addTo(gridGroup);
    }
    for (let lng = 86.3980; lng <= 86.4280; lng += 0.0025) {
      L.polyline([[23.7630, lng], [23.7860, lng]], {
        color: '#ffffff',
        weight: 1,
        opacity: 0.45,
        dashArray: '4, 6'
      }).addTo(gridGroup);
    }

    // Draw Pit Benches & Stripping Terraces
    const benchesGroup = layerGroupsRef.current.benches;
    MINE_PIT_BENCHES.forEach(bench => {
      L.polygon(bench.coords, {
        color: bench.color,
        weight: 2,
        dashArray: bench.dashArray,
        fillColor: bench.color,
        fillOpacity: 0.12
      }).addTo(benchesGroup)
        .bindTooltip(`<div class="font-mono text-xs bg-[rgb(var(--n-900))] text-slate-200 p-1.5 rounded shadow border border-slate-700"><strong style="color: ${bench.color}">${bench.name}</strong><div class="text-[12px] text-slate-400">Bench Elevation: ${bench.elevation}</div></div>`, { sticky: true });
    });

    // Draw Geological Fault Planes
    const faultsGroup = layerGroupsRef.current.faults;
    GEOLOGICAL_FAULTS.forEach(fault => {
      L.polyline(fault.coords, {
        color: fault.color,
        weight: fault.weight,
        dashArray: '8, 5'
      }).addTo(faultsGroup)
        .bindTooltip(`<div class="font-mono text-xs bg-[rgb(var(--n-900))] text-red-400 p-1.5 rounded shadow border border-red-500/40"><strong>⚡ ${fault.name}</strong><div class="text-[12px] text-slate-400">${fault.type}</div></div>`, { sticky: true });
    });

    // Draw Underground Haulage & Ventilation Tunnels
    const driftsGroup = layerGroupsRef.current.drifts;
    UNDERGROUND_DRIFTS.forEach(drift => {
      L.polyline(drift.coords, {
        color: drift.color,
        weight: 3,
        dashArray: '6, 6',
        opacity: 0.95
      }).addTo(driftsGroup)
        .bindTooltip(`<div class="font-mono text-xs bg-[rgb(var(--n-900))] text-slate-200 p-1.5 rounded shadow border border-slate-700"><strong>🚇 ${drift.name}</strong><div class="text-[12px] text-slate-400">Sub-surface Extraction Drift (-180m)</div></div>`, { sticky: true });
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Fetch and draw engineering reference layers from the backend spatial API
  // (replaces hardcoded coordinate arrays below when available)
  const [engineeringLayers, setEngineeringLayers] = useState(null);
  useEffect(() => {
    if (engineeringLayers) return;
    (async () => {
      try {
        const res = await apiFetch('/api/spatial/engineering-layers');
        if (res.ok) setEngineeringLayers(await res.json());
      } catch (e) {
        // Hardcoded geometry above remains as the offline fallback
      }
    })();
  }, [engineeringLayers]);

  // Redraw engineering layers from the backend when available
  useEffect(() => {
    if (!engineeringLayers || !mapInstanceRef.current) return;
    const lg = layerGroupsRef.current;
    if (!lg || !lg.boundary) return;

    // GeoJSON is [lng, lat]; Leaflet is [lat, lng]
    const toLp = (coords) => coords.map(([x, y]) => [y, x]);

    // Clear existing static engineering layer groups
    ['boundary', 'benches', 'faults', 'drifts', 'infrastructure'].forEach(name => {
      if (lg[name] && typeof lg[name].clearLayers === 'function') lg[name].clearLayers();
    });

    // Map backend GeoJSON layer keys to frontend layer group keys
    const LAYER_KEY_MAP = {
      mine_boundary: 'boundary',
      pit_benches: 'benches',
      benches: 'benches',
      faults: 'faults',
      drifts: 'drifts',
      infrastructure: 'infrastructure',
      zones: 'zones',
    };

    (engineeringLayers?.features || []).forEach(f => {
      const g = f?.geometry;
      const props = f?.properties || {};
      const mappedKey = LAYER_KEY_MAP[props.layer] || 'boundary';
      const targetGroup = lg[mappedKey] || lg.boundary;
      const prov = props.provenance || 'ENGINEERING CALCULATION';
      const name = props.name || props.id;
      const color = props.color || 'rgb(var(--cu-500))';

      const tooltip = `<div class="font-mono text-xs bg-[rgb(var(--n-900))] text-slate-200 p-1.5 rounded shadow border border-slate-700"><strong style="color: ${color}">${name}</strong><div class="text-[12px] text-cyan-300">${prov}</div></div>`;

      if (g?.type === 'Polygon') {
        const ring = toLp(g.coordinates[0]);
        L.polygon(ring, {
          color, weight: 2.5, dashArray: '8, 4', fillColor: color, fillOpacity: 0.12
        }).addTo(targetGroup).bindTooltip(tooltip, { sticky: true });
      } else if (g?.type === 'LineString') {
        L.polyline(toLp(g.coordinates), {
          color, weight: props.weight || 3, dashArray: props.dashArray || '6, 6', opacity: 0.9
        }).addTo(targetGroup).bindTooltip(tooltip, { sticky: true });
      } else if (g?.type === 'Point') {
        const pt = toLp([g.coordinates]);
        L.circleMarker(pt[0], { radius: 6, color, fillColor: color, fillOpacity: 0.4, weight: 1.5 })
          .addTo(targetGroup).bindTooltip(tooltip, { sticky: true });
      }
    });
  }, [engineeringLayers]);

  // Handle Basemap Switcher (Satellite vs Topo vs Terrain vs OSM)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layers = basemapLayersRef.current;
    if (!map || !layers) return;

    Object.values(layers).forEach(layer => {
      if (layer) {
        map.removeLayer(layer);
      }
    });

    const activeLayer = layers[mapStyle];
    if (activeLayer) {
      activeLayer.addTo(map);
    }
  }, [mapStyle]);

  // Update Layers Visibility
  useEffect(() => {
    const lg = layerGroupsRef.current;
    const map = mapInstanceRef.current;
    if (!map) return;

    Object.keys(layersVisible).forEach(key => {
      if (!lg[key]) return;
      if (layersVisible[key]) {
        if (!map.hasLayer(lg[key])) map.addLayer(lg[key]);
      } else {
        if (map.hasLayer(lg[key])) map.removeLayer(lg[key]);
      }
    });
  }, [layersVisible]);

  // Draw Dynamic Zones and InSAR Subsidence Heatmap
  useEffect(() => {
    const lg = layerGroupsRef.current.zones;
    const hm = layerGroupsRef.current.heatmap;
    if (!lg || !hm) return;

    lg.clearLayers();
    hm.clearLayers();

    // Zone polygons: LIVE BACKEND data (seeded PostGIS geometry via
    // /api/zones). Previously this iterated a frozen mockData constant, so
    // the map ignored zone changes and never showed API-driven state.
    // Provenance per zone is rendered explicitly — seeded geometry is never
    // presented as live survey data.
    const toLatLng = (p) => (Math.abs(p[0]) > 45 ? [p[1], p[0]] : [p[0], p[1]]);
    let insarCenter = null;

    (zones && zones.length ? zones : []).forEach(zone => {
      if (!zone.polygon || zone.polygon.length < 3) return;
      const zoneColor = zone.status === 'CRITICAL' ? '#dc2626'
        : zone.status === 'WARNING' ? '#d97706'
        : zone.status === 'CAUTION' ? '#eab308'
        : '#15803d';
      const prov = zone.provenance || { geometry: 'SEEDED DATABASE', status: 'SIMULATION' };
      const latLngs = zone.polygon.map(toLatLng);
      const poly = L.polygon(latLngs, {
        color: zoneColor,
        weight: zone.status === 'CRITICAL' ? 3.5 : 2.5,
        fillColor: zoneColor,
        fillOpacity: zone.status === 'CRITICAL' ? 0.32 : 0.20,
        dashArray: zone.status === 'CRITICAL' ? '6, 4' : '4, 4'
      });

      if (!insarCenter && (zone.status === 'CRITICAL' || zone.status === 'WARNING')) {
        const b = poly.getBounds().getCenter();
        insarCenter = [b.lat, b.lng];
      }

      poly.bindTooltip(`
        <div class="p-2.5 font-mono text-xs bg-[rgb(var(--n-900))] text-slate-200 rounded-lg shadow-xl border border-slate-700">
          <div class="font-bold uppercase mb-1 text-sm flex items-center gap-1.5" style="color: ${zoneColor}">
            <span class="w-2.5 h-2.5 rounded-full" style="background-color: ${zoneColor}"></span>
            ${zone.code}: ${zone.name}
          </div>
          <div class="grid grid-cols-2 gap-x-3 gap-y-1 text-[12px] pt-1 border-t border-slate-700/60">
            <span class="text-slate-400">Risk Severity:</span>
            <strong class="text-right" style="color: ${zoneColor}">${zone.status} (${zone.risk_score}%)</strong>
            <span class="text-slate-400">Subsidence Rate:</span>
            <strong class="text-right text-slate-100">${zone.subsidence_rate} mm/day</strong>
            <span class="text-slate-400">Miners Deployed:</span>
            <strong class="text-right text-slate-100">${zone.active_workers} Miners</strong>
            <span class="text-slate-400">Borehole Sensors:</span>
            <strong class="text-right text-slate-100">${zone.active_sensors} Transducers</strong>
            <span class="text-slate-400">Geometry Source:</span>
            <strong class="text-right text-cyan-300">${prov.geometry}</strong>
            <span class="text-slate-400">Status Source:</span>
            <strong class="text-right text-cyan-300">${prov.status}</strong>
          </div>
        </div>
      `, { sticky: true });

      poly.addTo(lg);
    });

    // Always draw InSAR Interferogram Deformation Fringes (SIMULATED — mock provider)
    const center = insarCenter || [23.7758, 86.4155];
    [
      { r: 85, label: '-14.2 mm/day Peak Sag', color: '#dc2626', fill: 0.34 },
      { r: 170, label: '-9.8 mm/day Delamination', color: '#ea580c', fill: 0.24 },
      { r: 260, label: '-5.4 mm/day Tension Creep', color: '#d97706', fill: 0.16 },
      { r: 350, label: '-2.1 mm/day Elastic Boundary', color: '#eab308', fill: 0.10 }
    ].forEach((ring) => {
      L.circle(center, {
        radius: ring.r,
        color: ring.color,
        weight: 2,
        fillColor: ring.color,
        fillOpacity: ring.fill,
        dashArray: '4, 4'
      }).addTo(hm)
        .bindTooltip(`<div class="font-mono text-xs bg-[rgb(var(--n-900))] text-slate-200 p-1.5 rounded shadow border border-slate-700"><strong>🛰️ InSAR Fringe (SIMULATED):</strong> <span style="color: ${ring.color}; font-weight: bold;">${ring.label}</span></div>`, { sticky: true });
    });
  }, [zones, evacuation]);

  // Draw Evacuation Routes & Blockades
  useEffect(() => {
    const lg = layerGroupsRef.current.routes;
    if (!lg) return;
    lg.clearLayers();

    if (!evacuation || !evacuation.routes) return;

    evacuation.routes.forEach(route => {
      const coords = route.coordinates || route.waypoints || [];
      const routeId = route.id || route.route_id;
      const isBlocked = route.status === 'BLOCKED';

      const poly = L.polyline(coords, {
        color: isBlocked ? 'rgb(var(--rd-500))' : 'rgb(var(--gr-500))',
        weight: isBlocked ? 4.5 : 5.5,
        opacity: 0.95,
        dashArray: isBlocked ? '8, 8' : '10, 8',
        className: isBlocked ? 'animated-dash-danger' : 'animated-dash-safe'
      });

      poly.bindTooltip(`
        <div class="p-2 font-mono text-xs bg-[rgb(var(--n-900))] text-slate-200 rounded-lg shadow-xl border border-slate-700">
          <div class="font-bold ${isBlocked ? 'text-red-400' : 'text-emerald-400'}">${route.name}</div>
          <div>Status: <strong class="text-slate-100">${route.status}</strong></div>
          ${route.block_reason ? `<div class="text-red-400">${route.block_reason}</div>` : (isBlocked ? '<div class="text-red-400">Route obstructed due to hazard</div>' : '<div class="text-emerald-400 font-bold">✓ Cleared Evacuation Corridor</div>')}
        </div>
      `, { sticky: true });

      poly.addTo(lg);

      // Blocked marker at route A midpoint
      if (isBlocked && coords.length > 1) {
        const blockIcon = L.divIcon({
          className: 'custom-block-icon',
          html: `
            <div class="relative flex items-center justify-center w-7 h-7 rounded-full bg-red-600 border-2 border-slate-900 shadow-xl animate-pulse">
              <span class="text-white font-extrabold text-xs">✕</span>
            </div>
          `,
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });
        L.marker(coords[1], { icon: blockIcon })
          .addTo(lg)
          .bindTooltip("<div class='font-mono font-bold text-xs text-red-400 bg-[rgb(var(--n-900))] p-2 rounded shadow-xl border border-red-500/40'>CRITICAL ROCKFALL: Roof Shear Delamination</div>", { sticky: true });
      }
    });
  }, [evacuation]);

  // Draw Infrastructure (Surface Substations, Refuge Chambers, Haul Roads)
  useEffect(() => {
    const lg = layerGroupsRef.current.infrastructure;
    if (!lg) return;
    lg.clearLayers();

    INFRASTRUCTURE_GEO.forEach(item => {
      if (item.type === 'Road' || item.type === 'Crack') {
        L.polyline(item.coords, {
          color: item.color,
          weight: item.type === 'Road' ? 3.5 : 2.5,
          dashArray: item.type === 'Crack' ? '4, 4' : null,
          opacity: 0.9
        }).addTo(lg).bindTooltip(`<div class="font-mono text-xs text-amber-300 bg-[rgb(var(--n-900))] p-1.5 rounded shadow border border-amber-500/40"><strong>${item.name}</strong> (${item.type})</div>`, { sticky: true });
      } else {
        const markerIcon = L.divIcon({
          className: 'infra-marker',
          html: `
            <div class="px-2 py-1 rounded bg-[rgb(var(--n-900))]/95 border-2 border-${item.type === 'Assembly' ? 'emerald-500' : 'amber-500'} text-[12px] font-mono font-extrabold text-slate-200 shadow-xl flex items-center gap-1.5 whitespace-nowrap">
              <span>${item.type === 'Assembly' ? '🚩' : '⚡'}</span>
              <span>${item.name}</span>
            </div>
          `,
          iconSize: [130, 26],
          iconAnchor: [65, 13]
        });
        L.marker(item.coords, { icon: markerIcon }).addTo(lg);
      }
    });
  }, []);

  // Draw Sensor Nodes (Borehole Rig Derricks & Extensometers)
  useEffect(() => {
    const lg = layerGroupsRef.current.sensors;
    if (!lg) return;
    lg.clearLayers();

    sensors.forEach(sensor => {
      const isCritical = ['CRITICAL', 'DANGER', 'FAILED', 'SUSPECTED_FAILURE'].includes(sensor.status);
      const isDegraded = sensor.status === 'DEGRADED' || sensor.isFrozen;
      const isWarning = sensor.status === 'WARNING' || sensor.status === 'CAUTION';
      const isOffline = sensor.status === 'OFFLINE' || sensor.status === 'STALE';

      const color = isCritical ? 'rgb(var(--rd-500))' : isDegraded ? '#ea580c' : isWarning ? 'rgb(var(--am-500))' : isOffline ? 'rgb(var(--n-500))' : 'rgb(var(--gr-500))';
      const isSelected = selectedSensor?.id === sensor.id;

      const sensorHtml = `
        <div class="relative flex items-center justify-center cursor-pointer group">
          ${isSelected ? `<div class="radar-beacon"></div>` : ''}
          ${isCritical ? `
            <span class="animate-ping absolute inline-flex h-9 w-9 rounded-full bg-red-500 opacity-75"></span>
            <span class="animate-pulse absolute inline-flex h-7 w-7 rounded-full bg-red-600/40"></span>
          ` : ''}
          <div class="relative flex items-center justify-center w-6 h-6 rounded-full border-2 shadow-xl transition-transform hover:scale-125 bg-[rgb(var(--n-900))]"
               style="border-color: ${isSelected ? 'rgb(var(--am-500))' : color}; ${isSelected ? 'box-shadow: 0 0 16px rgb(var(--am-500));' : ''}">
            <span class="text-[12px] font-bold" style="color: ${color}">📡</span>
          </div>
          <div class="absolute -bottom-4 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[rgb(var(--n-900))] text-[12px] font-mono text-slate-200 border border-slate-700 shadow-md whitespace-nowrap pointer-events-none ${isSelected ? 'opacity-100 ring-2 ring-amber-500 font-extrabold text-amber-400' : 'opacity-0 group-hover:opacity-100'} transition-opacity">
            ${sensor.id}
          </div>
        </div>
      `;

      const icon = L.divIcon({
        className: 'custom-sensor-icon',
        html: sensorHtml,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });

      const marker = L.marker([sensor.lat, sensor.lng], { icon });

      marker.on('click', () => {
        selectSensorNode(sensor);
      });

      marker.bindTooltip(`
        <div class="p-2.5 font-mono text-xs bg-[rgb(var(--n-900))] text-slate-200 min-w-[220px] rounded-lg shadow-2xl border border-slate-700">
          <div class="flex items-center justify-between border-b border-slate-700 pb-1 mb-1.5">
            <span class="font-extrabold text-amber-400 flex items-center gap-1">
              <span>🏗️</span> ${sensor.id} (${sensor.name})
            </span>
            <span class="px-1.5 py-0.5 text-[11px] font-bold rounded-full" style="background-color: color-mix(in srgb, ${color} 15%, transparent); color: ${color}; border: 1px solid color-mix(in srgb, ${color} 35%, transparent)">
              ${sensor.status}
            </span>
          </div>
          <div class="grid grid-cols-2 gap-x-3 gap-y-1 text-[12px]">
            <span class="text-slate-400">Angular Tilt:</span>
            <span class="font-bold text-slate-100 text-right">${sensor.tilt}°</span>
            <span class="text-slate-400">Micro-Strain:</span>
            <span class="font-bold text-slate-100 text-right">${sensor.strain_ue} µε</span>
            <span class="text-slate-400">Displacement:</span>
            <span class="font-bold text-slate-100 text-right">${sensor.displacement_rate_mm_hr} mm/h</span>
            <span class="text-slate-400">Methane (CH4):</span>
            <span class="font-bold text-slate-100 text-right">${sensor.methane_pct}%</span>
            <span class="text-slate-400">Battery Level:</span>
            <span class="font-bold text-emerald-400 text-right">${sensor.battery}%</span>
          </div>
          <div class="mt-2 text-center text-[12px] text-cyan-400 font-bold bg-cyan-950/40 py-0.5 rounded border border-cyan-800/50">
            Click marker to inspect telemetry & AI diagnostics
          </div>
        </div>
      `, { sticky: true });

      marker.addTo(lg);
    });
  }, [sensors, selectedSensor, selectSensorNode]);

  // Fly to sensor ONLY when the user picks a different sensor ID (never on idle telemetry refresh)
  const lastFlownSensorIdRef = useRef(selectedSensor?.id ?? null);
  useEffect(() => {
    if (!mapInstanceRef.current || !selectedSensor) return;
    if (selectedSensor.id === lastFlownSensorIdRef.current) return;
    lastFlownSensorIdRef.current = selectedSensor.id;
    if (selectedSensor.lat && selectedSensor.lng) {
      mapInstanceRef.current.flyTo([selectedSensor.lat, selectedSensor.lng], 16, {
        duration: 1.2,
        easeLinearity: 0.25
      });
    }
  }, [selectedSensor]);

  // Pinpoint & fly straight to located worker (never swallowed by clusters or hidden behind toggle)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const pinGroup = layerGroupsRef.current.locatePin;
    if (!map || !pinGroup) return;
    pinGroup.clearLayers();
    if (!selectedWorker) return;

    const lat = Number(selectedWorker.lat);
    const lng = Number(selectedWorker.lng);
    if (!isFinite(lat) || !isFinite(lng)) return;

    // Ensure workers layer is visible whenever Locate is triggered
    setLayersVisible((prev) => (prev.workers ? prev : { ...prev, workers: true }));

    const isDanger = ['DANGER', 'CRITICAL', 'EVACUATE'].includes(String(selectedWorker.status || '').toUpperCase());
    const isCaution = ['CAUTION', 'WARNING'].includes(String(selectedWorker.status || '').toUpperCase());
    const accent = isDanger ? '#dc2626' : isCaution ? '#d97706' : '#c2410c';

    const pinHtml = `
      <div style="position:relative;width:0;height:0;pointer-events:auto;">
        <!-- Exact coordinate crosshair + flat pulsing target ring -->
        <div style="position:absolute;left:-20px;top:-20px;width:40px;height:40px;border-radius:999px;border:2px solid ${accent};opacity:0.45;" class="animate-ping"></div>
        <div style="position:absolute;left:-12px;top:-12px;width:24px;height:24px;border-radius:999px;border:2px solid ${accent};background:${accent}22;"></div>
        <div style="position:absolute;left:-4px;top:-4px;width:8px;height:8px;border-radius:999px;background:${accent};border:2px solid #ffffff;"></div>
        <!-- Crisp teardrop pin rising directly from exact coordinate -->
        <div style="position:absolute;left:-14px;top:-40px;width:28px;height:36px;display:flex;align-items:flex-start;justify-content:center;pointer-events:none;">
          <svg width="28" height="36" viewBox="0 0 28 36" aria-hidden="true">
            <path d="M14 1C6.8 1 1 6.8 1 14c0 9.6 13 21 13 21s13-11.4 13-21C27 6.8 21.2 1 14 1z" fill="${accent}" stroke="#ffffff" stroke-width="2"/>
            <circle cx="14" cy="14" r="5.5" fill="#ffffff"/>
          </svg>
        </div>
        <!-- Always-visible callout label directly above pin -->
        <div style="position:absolute;left:0;top:-46px;transform:translate(-50%,-100%);white-space:nowrap;background:rgb(var(--n-900));color:rgb(var(--n-100));border:2px solid ${accent};border-radius:10px;padding:5px 10px;font-family:Barlow,sans-serif;font-size:12px;line-height:1.25;">
          <div style="font-weight:700;display:flex;align-items:center;gap:6px;">
            <span>${selectedWorker.name || selectedWorker.code}</span>
            <span style="font-size:11px;font-weight:700;color:${accent};">(${selectedWorker.code || selectedWorker.id})</span>
          </div>
          <div style="font-size:11px;color:rgb(var(--n-400));">
            ${selectedWorker.zone || 'Underground'} · ${selectedWorker.status || 'SAFE'}${selectedWorker.heart_rate ? ` · ${selectedWorker.heart_rate} bpm` : ''}
          </div>
        </div>
      </div>
    `;

    const pinIcon = L.divIcon({
      className: 'tm-worker-pinpoint',
      html: pinHtml,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    const pinMarker = L.marker([lat, lng], {
      icon: pinIcon,
      zIndexOffset: 5000,
      interactive: true,
    }).addTo(pinGroup);

    pinMarker.on('click', () => {
      selectWorkerNode(null);
    });

    // Delay briefly when freshly switching from Worker Safety tab so container width is settled
    const timer = setTimeout(() => {
      if (!mapInstanceRef.current) return;
      mapInstanceRef.current.invalidateSize();
      mapInstanceRef.current.setView([lat, lng], 18, { animate: true, duration: 0.7 });
    }, 120);

    return () => {
      clearTimeout(timer);
      pinGroup.clearLayers();
    };
  }, [selectedWorker, selectWorkerNode]);

  // Draw Workers (Underground Personnel Tracking)
  useEffect(() => {
    const lg = layerGroupsRef.current.workers;
    if (!lg) return;
    lg.clearLayers();

    workers.forEach(w => {
      const isDanger = w.status === 'DANGER';
      const isCaution = w.status === 'CAUTION';
      const color = isDanger ? 'rgb(var(--rd-500))' : (isCaution ? 'rgb(var(--am-500))' : 'rgb(var(--gr-500))');
      const isSelected = selectedWorker && (selectedWorker.id === w.id || selectedWorker.code === w.code);

      const workerHtml = `
        <div class="relative flex items-center justify-center cursor-pointer group">
          ${isDanger && !isSelected ? `<span class="animate-ping absolute inline-flex h-6 w-6 rounded-full bg-red-500 opacity-80"></span>` : ''}
          <div class="relative flex items-center justify-center rounded-full border-2 border-slate-900 shadow-xl transition-transform hover:scale-125 ${
            isSelected ? 'w-5 h-5 opacity-0' : 'w-4 h-4'
          }" style="background-color: ${color};">
            <span class="text-[12px] font-bold text-white">👷</span>
          </div>
          <div class="absolute -bottom-4 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[rgb(var(--n-900))] text-[12px] font-mono text-slate-200 border border-slate-700 shadow-md whitespace-nowrap pointer-events-none ${
            isSelected ? 'opacity-0' : 'opacity-0 group-hover:opacity-100'
          } transition-opacity">
            ${w.code}
          </div>
        </div>
      `;

      const icon = L.divIcon({
        className: 'custom-worker-icon',
        html: workerHtml,
        iconSize: isSelected ? [28, 28] : [16, 16],
        iconAnchor: isSelected ? [14, 14] : [8, 8]
      });

      const marker = L.marker([w.lat, w.lng], { 
        icon,
        zIndexOffset: isSelected ? 1000 : 100
      });

      marker.on('click', () => {
        selectWorkerNode(w);
      });

      marker.bindTooltip(`
        <div class="p-2 font-mono text-xs bg-[rgb(var(--n-900))] text-slate-200 rounded-lg shadow-xl border border-slate-700">
          <div class="font-bold text-slate-100 flex items-center gap-1">
            <span>👷</span> ${w.code} &bull; ${w.name}
          </div>
          <div class="text-[12px] text-slate-400">Location: <strong class="text-slate-200">${w.zone}</strong></div>
          <div class="text-[12px] font-bold" style="color: ${color}">Biotelemetry Status: ${w.status}</div>
          <div class="text-[12px] text-slate-400">Pulse: ${w.heart_rate} bpm | SpO2: ${w.spo2}% | Strata Depth: ${w.depth_m}m</div>
          <div class="mt-1 text-center text-[12px] text-cyan-400 font-bold bg-cyan-950/40 py-0.5 rounded border border-cyan-800/50">
            Nearest Exit: ${w.zone === 'Zone B' ? 'Route B (East Drift)' : 'Route 1 (Main Incline)'}
          </div>
        </div>
      `, { sticky: true });

      marker.addTo(lg);
    });
  }, [workers, selectedWorker, selectWorkerNode]);

  // Handle map controls
  const handleZoomIn = () => mapInstanceRef.current?.zoomIn();
  const handleZoomOut = () => mapInstanceRef.current?.zoomOut();
  const handleResetCenter = () => mapInstanceRef.current?.setView(MINE_CENTER, 15);

  const toggleLayer = (key) => {
    setLayersVisible(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  // Zoom to selected zone if selectedZone changes
  useEffect(() => {
    if (selectedZone && mapInstanceRef.current && zones) {
      const zone = zones.find(z => z.code === selectedZone || z.name === selectedZone);
      if (zone && zone.polygon) {
        const poly = L.polygon(zone.polygon);
        
        // Wait for Leaflet container to fully render layout before calculating bounds
        setTimeout(() => {
          if (!mapInstanceRef.current) return;
          mapInstanceRef.current.invalidateSize();
          mapInstanceRef.current.fitBounds(poly.getBounds(), { padding: [50, 50], maxZoom: 17, animate: true, duration: 1 });
          
          // Drop a temporary ping to "mention the issue"
          const center = poly.getBounds().getCenter();
          const popup = L.popup({ closeOnClick: false, autoClose: false, className: 'bg-[rgb(var(--n-900))] text-white border-red-500' })
            .setLatLng(center)
            .setContent(`<div class="p-1 font-bold text-red-400 font-mono text-sm tracking-wider">🚨 ALERT FOCUS: ${zone.code}</div><div class="text-[12px] text-slate-300 font-mono">Review sensors in this zone.</div>`)
            .openOn(mapInstanceRef.current);
            
          // Auto-close after 8 seconds
          setTimeout(() => {
             if (mapInstanceRef.current) mapInstanceRef.current.closePopup(popup);
          }, 8000);
        }, 300);
      }
    }
  }, [selectedZone, zones]);

  return (
    <div className={`relative isolate z-0 rounded-[12px] border border-slate-700 bg-[rgb(var(--n-900))] overflow-hidden flex flex-col ${
      isFullscreen ? 'fixed inset-4 z-[990]' : 'h-full min-h-[580px] xl:min-h-[640px]'
    }`}>
      {/* Solid Readable Header Bar ABOVE Map */}
      <div className="shrink-0 z-[50] flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 bg-[rgb(var(--n-900))] border-b border-slate-700">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
            <h2 className="text-sm font-bold tracking-wide text-[rgb(var(--n-100))] uppercase">
              GIS Mining Command Map
            </h2>
            <span className="px-2 py-0.5 text-[11px] rounded-full bg-[rgb(var(--cu-950))] text-[rgb(var(--cu-500))] border border-[rgb(var(--cu-800))] font-bold">
              Jharia · Panel 17-B
            </span>
          </div>
        </div>

        {/* Clean Controls Bar: Basemap Toggle, 3D Twin, Layers */}
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto max-w-full text-xs">
          {/* Basemap Switcher */}
          <LiquidTabs
            size="xs"
            value={mapStyle}
            onChange={setMapStyle}
            ariaLabel="Basemap style"
            items={[
              { id: 'satellite', label: 'Satellite', icon: Satellite },
              { id: 'topo', label: 'Topo', icon: Mountain },
              { id: 'terrain', label: 'Dark GIS', icon: Activity },
              { id: 'osm', label: 'Street', icon: MapIcon },
            ]}
          />

          <button
            type="button"
            onClick={onOpenDigitalTwin}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer"
            style={{ background: 'rgb(var(--cu-500))', color: 'rgb(var(--on))' }}
          >
            <Navigation className="w-3 h-3" />
            <span>3D Twin</span>
          </button>

          <div ref={layerMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setShowLayerMenu(!showLayerMenu)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[rgb(var(--n-950))] border border-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              <Layers className="w-3 h-3" style={{ color: 'rgb(var(--cu-500))' }} />
              <span>Layers</span>
            </button>

            {showLayerMenu && (
              <div className="dropdown-content fixed left-3 right-3 bottom-24 max-h-[60vh] overflow-y-auto z-[1200] sm:absolute sm:bottom-auto sm:left-auto sm:right-0 sm:top-full sm:mt-1.5 sm:w-64 sm:max-h-none sm:z-[200] p-3 rounded-[12px] bg-[rgb(var(--n-900))] border border-slate-700 shadow-2xl text-xs space-y-1 text-slate-200">
                <div className="font-bold border-b border-slate-700 pb-2 mb-1 flex items-center justify-between text-xs">
                  <span>Map Layers</span>
                  <span style={{ color: 'rgb(var(--cu-500))' }}>
                    {Object.values(layersVisible).filter(Boolean).length} ON
                  </span>
                </div>
                {[
                  { key: 'benches', label: 'Pit Benches & Terraces', color: 'rgb(var(--cu-500))' },
                  { key: 'faults', label: 'Geological Faults (F1/F3)', color: 'rgb(var(--rd-500))' },
                  { key: 'drifts', label: 'Haulage & Intake Tunnels', color: 'rgb(var(--gr-500))' },
                  { key: 'heatmap', label: 'InSAR Subsidence Fringes', color: 'rgb(var(--am-500))' },
                  { key: 'zones', label: 'Panel Sectors (A–D)', color: 'rgb(var(--am-500))' },
                  { key: 'sensors', label: 'Borehole Nodes', color: 'rgb(var(--cu-500))' },
                  { key: 'workers', label: 'Underground Miners', color: 'rgb(var(--gr-500))' },
                  { key: 'routes', label: 'Evacuation Corridors', color: 'rgb(var(--gr-500))' },
                  { key: 'infrastructure', label: 'Substations & Assembly', color: 'rgb(var(--am-500))' },
                  { key: 'grid', label: '100m Survey Grid', color: 'rgb(var(--n-400))' }
                ].map(item => (
                  <button
                    type="button"
                    key={item.key}
                    onClick={() => toggleLayer(item.key)}
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-[rgb(var(--n-800))] cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span>{item.label}</span>
                    </div>
                    <span className="text-[11px] font-bold" style={{ color: layersVisible[item.key] ? 'rgb(var(--gr-500))' : 'rgb(var(--n-500))' }}>
                      {layersVisible[item.key] ? 'ON' : 'OFF'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Map Viewport Wrapper — clean unobstructed space */}
      <div className="relative flex-1 min-h-0 w-full">
        {/* Compact Compass Rosette (Top Right) */}
        <button
          type="button"
          onClick={handleResetCenter}
          className="absolute top-3 right-3 z-[25] w-11 h-11 rounded-full bg-[rgb(var(--n-900))] border border-slate-700 flex items-center justify-center cursor-pointer"
          title="True North — Click to recenter"
        >
          <span className="absolute top-0.5 text-[12px] font-bold" style={{ color: 'rgb(var(--rd-500))' }}>N</span>
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <polygon points="12,3 14.5,12 12,10.5 9.5,12" fill="rgb(var(--rd-500))" />
            <polygon points="12,21 14.5,12 12,13.5 9.5,12" fill="rgb(var(--n-500))" />
            <circle cx="12" cy="12" r="1.8" fill="rgb(var(--n-100))" />
          </svg>
        </button>

        {/* Compact Zoom Controls (Right Center) */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 z-[25] flex flex-col gap-1 bg-[rgb(var(--n-900))] border border-slate-700 rounded-[12px] p-1">
          <button type="button" onClick={handleZoomIn} className="w-8 h-8 rounded-lg hover:bg-[rgb(var(--n-800))] text-slate-200 flex items-center justify-center cursor-pointer" title="Zoom In">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button type="button" onClick={handleZoomOut} className="w-8 h-8 rounded-lg hover:bg-[rgb(var(--n-800))] text-slate-200 flex items-center justify-center cursor-pointer" title="Zoom Out">
            <ZoomOut className="w-4 h-4" />
          </button>
          <button type="button" onClick={handleResetCenter} className="w-8 h-8 rounded-lg hover:bg-[rgb(var(--n-800))] flex items-center justify-center cursor-pointer" style={{ color: 'rgb(var(--cu-500))' }} title="Recenter Map">
            <Crosshair className="w-4 h-4" />
          </button>
        </div>

        {/* Leaflet DOM Canvas Container */}
        <div ref={mapContainerRef} className="w-full h-full relative isolate z-0 bg-[rgb(var(--n-950))]" />
      </div>

      {/* Clean Solid Footer BELOW Map — Zero Overlap, Zero Clipping */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 bg-[rgb(var(--n-900))] border-t border-slate-700 text-xs text-slate-300">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-data">
          <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'rgb(var(--cu-500))' }}>
            <Crosshair className="w-3.5 h-3.5" />
            {cursorGeo.lat}°N, {cursorGeo.lng}°E
          </span>
          <span className="text-slate-400">UTM: {cursorGeo.utmE}, {cursorGeo.utmN}</span>
          <span className="font-semibold" style={{ color: 'rgb(var(--gr-500))' }}>Elev: {cursorGeo.elevation}</span>
          <span style={{ color: 'rgb(var(--am-500))' }}>{cursorGeo.seam}</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-400">
          <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: 'rgb(var(--cu-500))' }} />Pit Benches</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: 'rgb(var(--rd-500))' }} />Fault F1</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: 'rgb(var(--am-500))' }} />InSAR (Sim)</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: 'rgb(var(--gr-500))' }} />Escape Route</span>
        </div>
      </div>
    </div>
  );
}

