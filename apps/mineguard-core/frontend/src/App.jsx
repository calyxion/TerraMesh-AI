import React, { useState, useEffect, useLayoutEffect, useRef, Suspense, lazy } from 'react';
import { LayoutDashboard, MapPin, Box, BellRing, Settings } from 'lucide-react';
import Header from './components/common/Header';
import Sidebar from './components/common/Sidebar';
import SystemStatus from './components/common/SystemStatus';
import SensorDetailDrawer from './components/common/SensorDetailDrawer';
import IncidentDetailDrawer from './components/common/IncidentDetailDrawer';

// Core Dashboard Widgets (kept eager for fast first paint)
import CriticalBanner from './components/dashboard/CriticalBanner';
import KPICards from './components/dashboard/KPICard';
import RiskMap from './components/dashboard/RiskMap';
import AIRiskPanel from './components/dashboard/AIRiskPanel';
import EvacuationPanel from './components/dashboard/EvacuationPanel';
import RiskTrendChart from './components/dashboard/RiskTrendChart';
import MinerSafetyCultureCard from './components/dashboard/MinerSafetyCultureCard';
import LoginView from './components/views/LoginView';

// Code-split Dedicated Views
const SensorNetworkView = lazy(() => import('./components/views/SensorNetworkView'));
const WorkerSafetyView = lazy(() => import('./components/views/WorkerSafetyView'));
const AIPredictionView = lazy(() => import('./components/views/AIPredictionView'));
const DynamicEvacuationView = lazy(() => import('./components/views/DynamicEvacuationView'));
const AlertCenterView = lazy(() => import('./components/views/AlertCenterView'));
const ReportsView = lazy(() => import('./components/views/ReportsView'));
const SettingsView = lazy(() => import('./components/views/SettingsView'));
const DigitalTwinView = lazy(() => import('./components/views/DigitalTwinView'));
const BroadcastManagementView = lazy(() => import('./components/views/BroadcastManagementView'));

// Code-split Modals
const EvacuationModal = lazy(() => import('./components/modals/EvacuationModal'));
const BroadcastModal = lazy(() => import('./components/modals/BroadcastModal'));
const ManualSmsModal = lazy(() => import('./components/modals/ManualSmsModal'));
const ReportModal = lazy(() => import('./components/modals/ReportModal'));
const DiagnosticsModal = lazy(() => import('./components/modals/DiagnosticsModal'));
const WorkerSafetyModal = lazy(() => import('./components/modals/WorkerSafetyModal'));
const DigitalTwinModal = lazy(() => import('./components/modals/DigitalTwinModal'));
const SettingsModal = lazy(() => import('./components/modals/SettingsModal'));

import { useAuth } from './context/AuthContext';
import { useMineData } from './context/MineDataContext';

export default function App() {
  const { isAuthenticated } = useAuth();
  const { selectSensorNode, selectWorkerNode, selectZoneNode } = useMineData();

  // Navigation & Layout (Default: 'dashboard')
  const [activeTab, setActiveTab] = useState(() => {
    return localStorage.getItem('mineguard_active_tab') || 'dashboard';
  });
  
  useEffect(() => {
    localStorage.setItem('mineguard_active_tab', activeTab);
  }, [activeTab]);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // Auto-collapse sidebar on narrow desktop / tablet
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1200) {
        setIsSidebarCollapsed(true);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Side Drawer States
  const [drawerSensor, setDrawerSensor] = useState(null);
  const [isSensorDrawerOpen, setIsSensorDrawerOpen] = useState(false);

  const [drawerIncident, setDrawerIncident] = useState(null);
  const [isIncidentDrawerOpen, setIsIncidentDrawerOpen] = useState(false);

  // Modal States
  const [isEvacModalOpen, setIsEvacModalOpen] = useState(false);
  const [isBroadcastModalOpen, setIsBroadcastModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isDiagnosticsModalOpen, setIsDiagnosticsModalOpen] = useState(false);
  const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false);
  const [isDigitalTwinModalOpen, setIsDigitalTwinModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  const handleOpenSensorDrawer = (sensor) => {
    setDrawerSensor(sensor);
    setIsSensorDrawerOpen(true);
  };

  const handleOpenIncidentDrawer = (incident) => {
    setDrawerIncident(incident);
    setIsIncidentDrawerOpen(true);
  };

  const handleLocateSensorOnMap = (sensor) => {
    selectSensorNode(sensor);
    setIsDiagnosticsModalOpen(false);
    setIsSensorDrawerOpen(false);
    setActiveTab('map');
  };

  const handleLocateWorkerOnMap = (worker) => {
    if (worker) selectWorkerNode(worker);
    setIsWorkerModalOpen(false);
    setActiveTab('map');
  };

  const handleLocateZoneOnMap = (zone) => {
    if (zone) selectZoneNode(zone);
    setActiveTab('map');
  };

  const [prefilledBroadcastId, setPrefilledBroadcastId] = useState(null);
  const [isManualSmsModalOpen, setIsManualSmsModalOpen] = useState(false);
  const [manualSmsBroadcastId, setManualSmsBroadcastId] = useState(null);

  useEffect(() => {
    const handleOpenComposer = (e) => {
      if (e.detail && typeof e.detail === 'string') {
        setPrefilledBroadcastId(e.detail);
      } else {
        setPrefilledBroadcastId(null);
      }
      setIsBroadcastModalOpen(true);
    };

    const handleOpenManualSms = (e) => {
      if (e.detail && typeof e.detail === 'string') {
        setManualSmsBroadcastId(e.detail);
      } else if (e.detail && e.detail.broadcastId) {
        setManualSmsBroadcastId(e.detail.broadcastId);
      } else {
        setManualSmsBroadcastId(null);
      }
      setIsManualSmsModalOpen(true);
    };
    
    window.addEventListener('open-broadcast-composer', handleOpenComposer);
    window.addEventListener('open-manual-sms-composer', handleOpenManualSms);
    return () => {
      window.removeEventListener('open-broadcast-composer', handleOpenComposer);
      window.removeEventListener('open-manual-sms-composer', handleOpenManualSms);
    };
  }, []);

  // If user is not authenticated, show LoginView
  if (!isAuthenticated) {
    return <LoginView />;
  }

  return (
    <div className="app-shell selection:bg-cyan-500/20 selection:text-cyan-200">
      
      {/* Top Header Shell */}
      <header className="shrink-0 z-30">
        <Header
          onOpenSettings={() => setActiveTab('settings')}
          onOpenBroadcast={() => setIsBroadcastModalOpen(true)}
          onNavigate={(tabId) => setActiveTab(tabId)}
          onSelectSensor={handleOpenSensorDrawer}
          onSelectIncident={handleOpenIncidentDrawer}
          onToggleMobileNav={() => setIsMobileNavOpen(prev => !prev)}
        />
      </header>

      {/* Main Body Shell (In-Flow Sidebar + In-Flow Scrollable Viewport) */}
      <div className="flex-1 flex min-h-0 min-w-0 overflow-hidden relative">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
          isMobileOpen={isMobileNavOpen}
          setIsMobileOpen={setIsMobileNavOpen}
          onOpenBroadcast={() => setIsBroadcastModalOpen(true)}
        />

        {/* Scrollable Viewport: Contains internal page layouts */}
        <main
          id="main-content-region"
          tabIndex="-1"
          className="app-main-viewport p-4 md:p-6 lg:p-7 pb-24 md:pb-7 flex flex-col focus:outline-none"
        >
          <div key={activeTab} className="flex-1 w-full max-w-[1680px] mx-auto min-w-0 view-enter">
            <Suspense fallback={<div className="p-8 text-center text-sm text-slate-400">Loading view…</div>}>
            {/* ======================================================== */}
            {/* 1. OPERATIONS: OVERVIEW DASHBOARD                        */}
            {/* ======================================================== */}
            {activeTab === 'dashboard' && (
              <div className="dashboard-layout flex flex-col gap-5 w-full">
                
                <CriticalBanner onEvacuate={() => setIsEvacModalOpen(true)} />

                {/* Level 1: Compact Status Band */}
                <section className="w-full">
                  <KPICards
                    onOpenSensors={() => setActiveTab('sensors')}
                    onOpenWorkers={() => setActiveTab('workers')}
                    onOpenZones={() => setActiveTab('map')}
                    onSelectSensor={handleOpenSensorDrawer}
                  />
                </section>

                {/* Priority 1 & 2: GIS Spatial Map and Risk Trend — equal parallel heights */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-stretch">
                  <section className="w-full xl:col-span-2 flex flex-col">
                    <RiskMap
                      onOpenEvacuationModal={() => setIsEvacModalOpen(true)}
                      onOpenDigitalTwin={() => setIsDigitalTwinModalOpen(true)}
                    />
                  </section>
                  <section className="w-full xl:col-span-1 flex flex-col">
                    <RiskTrendChart />
                  </section>
                </div>

                {/* Priority 3 & 4: AI Risk Assessment and Evacuation Escalation — equal parallel heights */}
                <div className="grid grid-cols-1 2xl:grid-cols-5 gap-5 items-stretch">
                  <section className="w-full 2xl:col-span-3 flex flex-col">
                    <AIRiskPanel />
                  </section>

                  <section className="w-full 2xl:col-span-2 flex flex-col">
                    <EvacuationPanel
                      onOpenEvacuationModal={() => setIsEvacModalOpen(true)}
                      onOpenMapRoute={() => setActiveTab('map')}
                    />
                  </section>
                </div>

                {/* Priority 5: Operational Culture */}
                <section className="w-full">
                  <MinerSafetyCultureCard />
                </section>
              </div>
            )}

            {/* ======================================================== */}
            {/* 2. OPERATIONS: LIVE MINE MAP (Full Screen GIS)           */}
            {/* ======================================================== */}
            {activeTab === 'map' && (
              <div className="space-y-4 w-full">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-slate-100">
                      Live Mine Spatial Map &mdash; Jharia Colliery
                    </h2>
                    <span className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-mono-data">
                      GIS 2D
                    </span>
                  </div>
                  <button
                    onClick={() => setActiveTab('dashboard')}
                    className="px-3 py-1.5 rounded-md bg-[rgb(var(--n-900))] border border-slate-700 text-xs text-cyan-400 hover:bg-[rgb(var(--n-800))] transition-colors cursor-pointer"
                  >
                    &larr; Back to Overview
                  </button>
                </div>
                <div className="h-[740px] rounded-lg overflow-hidden border border-slate-800 shadow-xl">
                  <RiskMap onOpenEvacuationModal={() => setIsEvacModalOpen(true)} />
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* 3. OPERATIONS: 3D DIGITAL TWIN                           */}
            {/* ======================================================== */}
            {activeTab === 'digital-twin' && (
              <DigitalTwinView 
                onOpenEvacuationModal={() => setIsEvacModalOpen(true)}
                onSelectSensor={handleOpenSensorDrawer}
                onNavigate={(tabId) => setActiveTab(tabId)}
              />
            )}

            {/* ======================================================== */}
            {/* 4. MONITORING: SENSORS & WORKERS                         */}
            {/* ======================================================== */}
            {activeTab === 'sensors' && (
              <SensorNetworkView onSelectSensor={handleOpenSensorDrawer} />
            )}

            {activeTab === 'workers' && (
              <WorkerSafetyView 
                onOpenBroadcast={() => setIsBroadcastModalOpen(true)}
                onOpenEvacuation={() => setActiveTab('evacuation')}
                onLocateWorkerOnMap={handleLocateWorkerOnMap}
              />
            )}

            {/* ======================================================== */}
            {/* 5. INTELLIGENCE: RISK PREDICTION                         */}
            {/* ======================================================== */}
            {activeTab === 'prediction' && (
              <AIPredictionView />
            )}

            {/* ======================================================== */}
            {/* 6. SAFETY: ALERTS & EVACUATION                           */}
            {/* ======================================================== */}
            {activeTab === 'alerts' && (
              <AlertCenterView 
                onOpenBroadcast={() => setIsBroadcastModalOpen(true)}
                onSelectAlert={handleOpenIncidentDrawer}
                onSelectAlertZone={handleLocateZoneOnMap}
              />
            )}

            {activeTab === 'evacuation' && (
              <DynamicEvacuationView 
                onOpenEvacuationModal={() => setIsEvacModalOpen(true)}
                onOpenMapRoute={() => setActiveTab('map')}
              />
            )}

            {activeTab === 'broadcasts' && (
              <BroadcastManagementView 
                 onOpenBroadcastGroup={() => {}}
              />
            )}

            {/* ======================================================== */}
            {/* 7. SYSTEM: REPORTS & SETTINGS                            */}
            {/* ======================================================== */}
            {activeTab === 'reports' && (
              <ReportsView onOpenReportModal={() => setIsReportModalOpen(true)} />
            )}

            {activeTab === 'settings' && (
              <SettingsView />
            )}
            </Suspense>
          </div>
        </main>
      </div>

      {/* Floating Pill Mobile Bottom Navigation Bar with liquid-spring gliding pill */}
      <FloatingBottomNav activeTab={activeTab} onSelect={setActiveTab} />

      {/* Progressive Disclosure Drawers */}
      <SensorDetailDrawer
        sensor={drawerSensor}
        isOpen={isSensorDrawerOpen}
        onClose={() => setIsSensorDrawerOpen(false)}
        onLocateOnMap={handleLocateSensorOnMap}
      />

      <IncidentDetailDrawer
        alertItem={drawerIncident}
        isOpen={isIncidentDrawerOpen}
        onClose={() => setIsIncidentDrawerOpen(false)}
        onLocateZone={handleLocateZoneOnMap}
        onStartEvacuation={() => setIsEvacModalOpen(true)}
      />

      {/* Telemetry Status Footer: In-Flow Flex Child (hidden on mobile where floating pill nav sits) */}
      <footer className="hidden md:block shrink-0 z-20">
        <SystemStatus />
      </footer>

      {/* Global Interactive Modals (lazy-loaded on demand) */}
      <Suspense fallback={null}>
      <EvacuationModal 
        isOpen={isEvacModalOpen} 
        onClose={() => setIsEvacModalOpen(false)} 
      />

      <BroadcastModal 
        isOpen={isBroadcastModalOpen} 
        onClose={() => {
          setIsBroadcastModalOpen(false);
          setPrefilledBroadcastId(null);
        }} 
        prefilledBroadcastId={prefilledBroadcastId}
      />

      <ManualSmsModal
        isOpen={isManualSmsModalOpen}
        onClose={() => {
          setIsManualSmsModalOpen(false);
          setManualSmsBroadcastId(null);
        }}
        targetBroadcastId={manualSmsBroadcastId}
        onSentSuccess={() => {
          window.dispatchEvent(new CustomEvent('broadcast-history-updated'));
        }}
      />

      <ReportModal 
        isOpen={isReportModalOpen} 
        onClose={() => setIsReportModalOpen(false)}
      />

      <DiagnosticsModal
        isOpen={isDiagnosticsModalOpen}
        onClose={() => setIsDiagnosticsModalOpen(false)}
        onLocateOnMap={handleLocateSensorOnMap}
      />

      <WorkerSafetyModal
        isOpen={isWorkerModalOpen}
        onClose={() => setIsWorkerModalOpen(false)}
        onLocateWorker={handleLocateWorkerOnMap}
      />

      <DigitalTwinModal
        isOpen={isDigitalTwinModalOpen}
        onClose={() => setIsDigitalTwinModalOpen(false)}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
      />
      </Suspense>

    </div>
  );
}

const MOBILE_NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview', Icon: LayoutDashboard },
  { id: 'map', label: 'Map', Icon: MapPin },
  { id: 'digital-twin', label: 'Twin', Icon: Box },
  { id: 'alerts', label: 'Alerts', Icon: BellRing },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

function FloatingBottomNav({ activeTab, onSelect }) {
  const navRef = useRef(null);
  const btnRefs = useRef({});
  const [pill, setPill] = useState({ x: 0, w: 0, ready: false });

  useLayoutEffect(() => {
    const update = () => {
      const nav = navRef.current;
      const btn = btnRefs.current[activeTab];
      if (!nav || !btn) return;
      const nr = nav.getBoundingClientRect();
      const br = btn.getBoundingClientRect();
      if (br.width === 0) return;
      setPill({ x: br.left - nr.left, w: br.width, ready: true });
    };
    update();
    const raf = requestAnimationFrame(update);
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', update);
    };
  }, [activeTab]);

  return (
    <nav
      ref={navRef}
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-3 left-3 right-3 z-40 h-16 px-1.5 flex items-center justify-around rounded-full bg-[rgb(var(--n-900))]/95 backdrop-blur-md border border-slate-700 shadow-xl"
    >
      {pill.ready && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 8,
            bottom: 8,
            left: 0,
            width: `${pill.w}px`,
            transform: `translateX(${pill.x}px)`,
            borderRadius: 999,
            background: 'rgb(var(--cu-500))',
            transition: 'transform .48s var(--cx-spring), width .32s var(--cx-ease)',
            willChange: 'transform, width',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
      )}
      {MOBILE_NAV_ITEMS.map(({ id, label, Icon }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            ref={(el) => { btnRefs.current[id] = el; }}
            type="button"
            onClick={() => onSelect(id)}
            aria-current={active ? 'page' : undefined}
            className="relative z-10 flex flex-col items-center justify-center gap-0.5 flex-1 h-12 rounded-full cursor-pointer text-[11px] font-semibold transition-colors duration-200"
            style={{ color: active ? 'rgb(var(--on))' : 'rgb(var(--n-400))' }}
          >
            <Icon className="w-4 h-4" strokeWidth={active ? 2.2 : 1.9} />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
