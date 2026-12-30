import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Bell, Settings, User, Volume2, VolumeX,
  ChevronDown, LogOut, Search, X, Radio, Clock, Menu,
  Sun, Moon, HelpCircle, ChevronLeft, ChevronRight
} from 'lucide-react';
import { useMineData } from '../../context/MineDataContext';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import CustomSelect from '../shared/CustomSelect';

export default function Header({ 
  onOpenSettings, 
  onOpenBroadcast, 
  onNavigate, 
  onSelectSensor, 
  onSelectIncident,
  onToggleMobileNav
}) {
  const {
    lastSyncSeconds,
    currentTime,
    soundEnabled,
    setSoundEnabled,
    alerts,
    sensors,
    workers,
    zones,
    isSirenActive,
    sirenCountdown,
    stopEmergencySiren,
    isOffline,
    demoActive,
    isSimulating,
    config
  } = useMineData();

  const { user, logout } = useAuth();
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [timeFormat, setTimeFormat] = useState(() => {
    try { return localStorage.getItem('terramesh_time_format') === '24h' ? '24h' : '12h'; } catch { return '12h'; }
  });
  useEffect(() => {
    const onFmt = (e) => setTimeFormat(e.detail === '24h' ? '24h' : '12h');
    window.addEventListener('terramesh-time-format-changed', onFmt);
    return () => window.removeEventListener('terramesh-time-format-changed', onFmt);
  }, []);
  const toggleTheme = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('terramesh_theme', next ? 'dark' : 'light'); } catch {}
    setDark(next);
  };
  const { t, i18n } = useTranslation();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showAlertMenu, setShowAlertMenu] = useState(false);
  const [selectedSite, setSelectedSite] = useState('ALL');

  // Global Search Modal (Ctrl+K / ParkNet style) & Tutorial Guide
  const [globalSearch, setGlobalSearch] = useState('');
  const [showCmdModal, setShowCmdModal] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const cmdInputRef = useRef(null);

  const TUTORIAL_STEPS = [
    {
      title: 'Command Overview',
      body: 'Check the critical banner, live KPI cards, and priority sensor exceptions at a glance. Click any card to jump directly to its screen or sensor drawer.',
      target: 'dashboard',
    },
    {
      title: 'Live GIS Mine Map',
      body: 'Toggle satellite, topo, dark GIS, or street basemaps. Filter pit benches, faults, InSAR fringes, workers, and safe evacuation corridors from Layers.',
      target: 'map',
    },
    {
      title: 'Real-Time Digital Twin',
      body: 'Inspect the 3D subsurface mine model, switch between 3D and 2D views, and test What-If sag scenarios with live sensor telemetry sync.',
      target: 'digital-twin',
    },
    {
      title: 'Search, Alerts & Settings',
      body: 'Press Ctrl+K anywhere to jump to sensors, workers, alerts, or screens. Change language, thresholds, and audio alerts in Settings.',
      target: 'settings',
    },
  ];

  // Acknowledged Alerts State (Local UI state for "Mark as Read")
  const [acknowledgedAlerts, setAcknowledgedAlerts] = useState(new Set());

  const handleAcknowledgeAlert = (e, id) => {
    e.stopPropagation();
    setAcknowledgedAlerts(prev => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  // Click Outside & Escape Key Listeners
  const alertRef = useRef(null);
  const profileRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (alertRef.current && !alertRef.current.contains(event.target)) {
        setShowAlertMenu(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSearchResults(false);
      }
    }

    function handleKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setShowCmdModal(prev => !prev);
        return;
      }
      if (event.key === 'Escape') {
        setShowAlertMenu(false);
        setShowProfileMenu(false);
        setShowCmdModal(false);
        setShowTutorial(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (showCmdModal) {
      setTimeout(() => cmdInputRef.current?.focus(), 30);
    } else {
      setGlobalSearch('');
    }
  }, [showCmdModal]);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const results = [];

    const navPages = [
      { id: 'dashboard', label: 'Overview', desc: 'Command center KPIs & alerts' },
      { id: 'map', label: 'Live Mine Map', desc: 'Satellite GIS & evacuation corridors' },
      { id: 'digital-twin', label: 'Digital Twin', desc: '3D subsurface model & simulation' },
      { id: 'sensors', label: 'Sensors', desc: 'Network health & borehole nodes' },
      { id: 'workers', label: 'Workers', desc: 'Underground personnel tracking' },
      { id: 'prediction', label: 'Risk Prediction', desc: 'AI forecast & deformation trends' },
      { id: 'alerts', label: 'Alerts', desc: 'Active incidents & acknowledgments' },
      { id: 'evacuation', label: 'Evacuation', desc: 'Corridors & muster protocols' },
      { id: 'broadcasts', label: 'Broadcasts', desc: 'Emergency SMS & dispatch' },
      { id: 'reports', label: 'Reports', desc: 'Compliance exports & logs' },
      { id: 'settings', label: 'Settings', desc: 'Language, thresholds & system config' },
    ];
    navPages.forEach(p => {
      if (!q || p.label.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q)) {
        results.push({
          type: 'PAGE',
          title: p.label,
          subtitle: p.desc,
          status: 'OPEN',
          badgeColor: 'bg-[rgb(var(--cu-950))] text-[rgb(var(--cu-500))] border-[rgb(var(--cu-800))]',
          action: () => { if (onNavigate) onNavigate(p.id); }
        });
      }
    });

    if (!q) return results.slice(0, 8);

    const sitesList = [
      'Sector 1 - Main Decline',
      'Sector 2 - West Intake Shaft',
      'Sector 3 - East Return Shaft',
      'Sector 4 - Longwall Panel 01',
      'Sector 5 - Depillaring Section',
      'Sector 6 - Underground Workshop',
      'Sector 7 - Borehole 03',
      'Sector 8 - Main Conveyor Drift'
    ];

    sitesList.forEach(site => {
      if (site.toLowerCase().includes(q)) {
        results.push({
          type: 'SITE',
          title: site,
          subtitle: 'Mining Sector',
          status: 'ACTIVE',
          badgeColor: 'bg-indigo-950/60 text-indigo-400 border-indigo-800',
          action: () => { setSelectedSite(site); }
        });
      }
    });

    (sensors || []).forEach(s => {
      if (
        s.id.toLowerCase().includes(q) || 
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.zone && s.zone.toLowerCase().includes(q)) ||
        (s.type && s.type.toLowerCase().includes(q))
      ) {
        results.push({
          type: 'SENSOR',
          title: s.id,
          subtitle: `${s.zone || 'Zone B'} • ${s.type || 'Sensor'}`,
          status: s.status,
          badgeColor: ['CRITICAL', 'DANGER', 'FAILED', 'SUSPECTED_FAILURE'].includes(s.status)
            ? 'bg-red-950/60 text-red-400 border-red-800'
            : (s.status === 'DEGRADED' || s.isFrozen)
            ? 'bg-orange-950/60 text-orange-400 border-orange-800'
            : s.status === 'WARNING'
            ? 'bg-amber-950/60 text-amber-400 border-amber-800'
            : 'bg-cyan-950/60 text-cyan-400 border-cyan-800',
          action: () => { if (onSelectSensor) onSelectSensor(s); }
        });
      }
    });

    (workers || []).forEach(w => {
      if (
        (w.name && w.name.toLowerCase().includes(q)) || 
        (w.code && w.code.toLowerCase().includes(q)) || 
        (w.zone && w.zone.toLowerCase().includes(q)) ||
        (w.role && w.role.toLowerCase().includes(q))
      ) {
        results.push({
          type: 'WORKER',
          title: w.code,
          subtitle: `${w.name} • ${w.zone}`,
          status: w.status,
          badgeColor: w.status === 'DANGER' ? 'bg-red-950/60 text-red-400 border-red-800' : 'bg-emerald-950/60 text-emerald-400 border-emerald-800',
          action: () => { if (onNavigate) onNavigate('workers'); }
        });
      }
    });

    (alerts || []).forEach(a => {
      if (
        (a.type && a.type.toLowerCase().includes(q)) || 
        (a.zone && a.zone.toLowerCase().includes(q)) ||
        (a.message && a.message.toLowerCase().includes(q))
      ) {
        results.push({
          type: 'ALERT',
          title: a.type || 'Alert',
          subtitle: a.zone || 'System',
          status: a.severity,
          badgeColor: a.severity === 'CRITICAL' ? 'bg-red-950/60 text-red-400 border-red-800' : 'bg-amber-950/60 text-amber-400 border-amber-800',
          action: () => { if (onSelectIncident) onSelectIncident(a); }
        });
      }
    });

    return results.slice(0, 10);
  }, [globalSearch, sensors, workers, alerts, onSelectSensor, onSelectIncident, onNavigate]);

  const unreadAlerts = (alerts || []).filter(a => !a.acknowledged && !acknowledgedAlerts.has(a.id));
  const formattedClock = timeFormat === '24h'
    ? currentTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })
    : currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

  const sites = [
    'Sector 1 - Main Decline',
    'Sector 2 - West Intake Shaft',
    'Sector 3 - East Return Shaft',
    'Sector 4 - Longwall Panel 01',
    'Sector 5 - Depillaring Section',
    'Sector 6 - Underground Workshop',
    'Sector 7 - Borehole 03',
    'Sector 8 - Main Conveyor Drift'
  ];

  return (
    <div className="w-full flex flex-col select-none">
      {/* Emergency Siren Banner */}
      {isSirenActive && (
        <div 
          role="alert" 
          className="w-full bg-red-900/90 text-white px-4 py-1.5 flex items-center justify-between border-b border-red-700 shadow-lg text-xs"
        >
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-amber-300 animate-pulse shrink-0" aria-hidden="true" />
            <span className="font-semibold tracking-wide">
              Critical Evacuation Alarm Active &mdash; <span className="font-mono-data text-amber-300 font-bold">{sirenCountdown}s</span> remaining
            </span>
          </div>
          <button
            onClick={stopEmergencySiren}
            className="px-2.5 py-1 rounded bg-red-950 hover:bg-red-900 text-red-200 border border-red-600 font-medium transition-colors text-xs cursor-pointer"
          >
            Silence Alarm
          </button>
        </div>
      )}

      {/* Main Header Bar */}
      <div className="h-14 px-2 sm:px-3 md:px-5 flex items-center justify-between gap-1.5 md:gap-3 w-full relative bg-[rgb(var(--n-900))] border-b border-slate-700">
        {/* Left: Mobile Nav Toggle + Brand Logo */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink">
          {/* Mobile Hamburger */}
          <button
            onClick={onToggleMobileNav}
            className="md:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-700/60"
            aria-label="Open navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div
            onClick={() => onNavigate && onNavigate('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer group"
            role="button"
            tabIndex={0}
            aria-label="Go to Overview dashboard"
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onNavigate && onNavigate('dashboard'); }}
          >
            <img
              src="/favicon.svg"
              alt="TerraMesh AI"
              className="w-8 h-8 rounded-lg shrink-0"
            />

            <div>
              <div className="flex items-center gap-1 leading-none">
                <span className="text-sm font-bold tracking-tight" style={{ color: 'rgb(var(--n-100))' }}>
                  TERRA<span style={{ color: 'rgb(var(--rd-500))' }}>MESH</span>
                </span>
                <span className="text-sm font-bold" style={{ color: 'rgb(var(--cu-500))' }}>AI</span>
              </div>
              <p className="hidden sm:block text-[12px] text-slate-500 font-normal leading-tight truncate max-w-[160px] sm:max-w-[220px]">
                {config?.general?.identity?.mineName || 'Mine-Safety Command Center'}
              </p>
            </div>
          </div>

          {/* Zone Selector placed cleanly on the LEFT side, away from the center Search bar */}
          <div className="hidden lg:flex items-center pl-3 ml-1 border-l border-slate-700">
            <CustomSelect
              pill
              value={selectedSite}
              onChange={setSelectedSite}
              ariaLabel="Select monitoring zone"
              className="shrink-0"
              options={[
                { value: 'ALL', label: 'Entire Mine (All Zones)' },
                ...(zones && zones.length
                  ? zones.map((z) => ({ value: z.code || z.id, label: `${z.code || z.id}${z.name ? ` · ${z.name}` : ''}` }))
                  : [
                      { value: 'Zone A', label: 'Zone A' },
                      { value: 'Zone B', label: 'Zone B' },
                      { value: 'Zone C', label: 'Zone C' },
                      { value: 'Zone D', label: 'Zone D' },
                    ]),
              ]}
            />
          </div>
        </div>

        {/* Center: Clean standalone Global Search bar */}
        <div className="hidden md:flex items-center flex-1 max-w-md mx-3 relative">
          <button
            type="button"
            onClick={() => setShowCmdModal(true)}
            className="tm-cmd-bar"
            aria-label="Open global search (Ctrl+K)"
          >
            <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="flex-1 text-left truncate">Search sensors, workers, pages…</span>
            <span className="tm-cmd-kbd">Ctrl K</span>
          </button>
        </div>

        {/* Right: Standalone Status Pill, Dual 12h/24h Bold Clock, Tutorial, Audio, Theme Icon, Alerts, Profile */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Standalone Live / Demo / Offline pill separated cleanly from brand name */}
          <span
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold"
            style={
              isOffline
                ? { background: 'rgb(var(--rd-950))', color: 'rgb(var(--rd-500))', border: '1px solid rgb(var(--rd-800))' }
                : (demoActive || isSimulating)
                ? { background: 'rgb(var(--am-950))', color: 'rgb(var(--am-500))', border: '1px solid rgb(var(--am-800))' }
                : { background: 'rgb(var(--gr-950))', color: 'rgb(var(--gr-500))', border: '1px solid rgb(var(--gr-800))' }
            }
            title={isOffline ? 'Backend unreachable — showing fallback data' : (demoActive || isSimulating) ? 'Running simulated telemetry' : 'Connected to live backend telemetry'}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'currentColor' }} aria-hidden="true" />
            {isOffline ? 'OFFLINE' : (demoActive || isSimulating) ? 'DEMO' : 'LIVE'}
          </span>

          {/* Bold clock respecting Settings 12h / 24h preference (no seconds) */}
          <div className="hidden lg:inline-flex tm-top-clock" title={`Local time (${timeFormat}) — change in Settings`}>
            <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: 'rgb(var(--cu-500))' }} aria-hidden="true" />
            <span className="font-bold">{formattedClock}</span>
          </div>

          {/* Mobile Search Icon */}
          <button
            type="button"
            onClick={() => setShowCmdModal(true)}
            className="md:hidden tm-icon-btn"
            aria-label="Global search"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Tutorial / Guide Icon */}
          <button
            type="button"
            onClick={() => { setTutorialStep(0); setShowTutorial(true); }}
            className="hidden sm:inline-flex tm-icon-btn"
            title="Quick Guide & Tutorial"
            aria-label="Open quick guide and tutorial"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* Sound Alarm Toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="tm-icon-btn"
            style={soundEnabled ? { background: 'rgb(var(--cu-950))', borderColor: 'rgb(var(--cu-800))', color: 'rgb(var(--cu-500))' } : undefined}
            title={soundEnabled ? 'Audio Alarms Active' : 'Audio Alarms Muted'}
            aria-label={soundEnabled ? 'Mute audio alarms' : 'Unmute audio alarms'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Theme Toggle (Icon-only circular button — Construct AI parity) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={dark ? 'Light mode' : 'Dark mode'}
            className="tm-icon-btn"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Alert Center Trigger */}
          <div ref={alertRef} className="relative">
            <button
              onClick={() => setShowAlertMenu(!showAlertMenu)}
              className="relative tm-icon-btn"
              title="Active Safety Alerts"
              aria-label={`Active Safety Alerts: ${unreadAlerts.length} unread`}
              aria-haspopup="dialog"
              aria-expanded={showAlertMenu}
            >
              <Bell className={`w-4 h-4 transition-transform duration-200 ${unreadAlerts.length > 0 ? 'text-amber-400' : ''}`} />
              {unreadAlerts.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-red-600 text-[12px] font-bold text-white font-mono-data animate-soft-pulse">
                  {unreadAlerts.length}
                </span>
              )}
            </button>

            {showAlertMenu && (
              <div
                className="dropdown-content fixed left-3 right-3 top-14 w-auto z-[1200] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-1.5 sm:w-80 sm:z-50 rounded-lg bg-[rgb(var(--n-900))] border border-slate-700/90 shadow-2xl p-3 text-xs"
                role="dialog"
                aria-label="Active alerts panel"
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-2">
                  <span className="font-semibold text-slate-200 text-xs">
                    Active Alerts ({unreadAlerts.length})
                  </span>
                  <div className="flex items-center gap-2.5">
                    {unreadAlerts.length > 0 && (
                      <button 
                        onClick={() => {
                          setAcknowledgedAlerts(prev => {
                            const next = new Set(prev);
                            unreadAlerts.forEach(a => next.add(a.id));
                            return next;
                          });
                        }} 
                        className="text-[12px] text-slate-400 hover:text-slate-200 cursor-pointer"
                      >
                        Acknowledge All
                      </button>
                    )}
                    <button 
                      onClick={() => { onOpenBroadcast && onOpenBroadcast(); setShowAlertMenu(false); }} 
                      className="text-[12px] text-cyan-400 font-medium hover:underline cursor-pointer"
                    >
                      Broadcast
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {unreadAlerts.length === 0 ? (
                    <div className="p-3 text-center text-slate-400 text-xs">No active unacknowledged alerts</div>
                  ) : (
                    unreadAlerts.slice(0, 4).map(alt => (
                      <div key={alt.id} className="p-2 rounded bg-[rgb(var(--n-900))] border border-slate-800 text-xs group relative transition-colors duration-150 hover:border-slate-700 hover:bg-[rgb(var(--n-800))]">
                        <div className="font-medium text-red-400 pr-14 text-xs">{alt.title}</div>
                        <div className="text-[12px] text-slate-400 mt-0.5 font-mono-data">{alt.zone} &bull; {alt.timestamp}</div>
                        <button 
                          onClick={(e) => handleAcknowledgeAlert(e, alt.id)}
                          className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[12px] font-medium transition-colors cursor-pointer"
                        >
                          Ack
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile */}
          <div ref={profileRef} className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2 p-1 rounded-md hover:bg-slate-800/60 transition-colors cursor-pointer"
              aria-haspopup="menu"
              aria-expanded={showProfileMenu}
              aria-label="Operator user menu"
            >
              <div className="w-7 h-7 rounded-md bg-[rgb(var(--n-900))] border border-slate-700 flex items-center justify-center text-cyan-400 font-semibold text-xs">
                {user?.name ? user.name.charAt(0).toUpperCase() : <User className="w-3.5 h-3.5" />}
              </div>
              <div className="text-left hidden sm:block leading-tight">
                <p className="text-xs font-medium text-slate-200 max-w-[120px] truncate">
                  {user?.name || 'Er. Poovarasan K'}
                </p>
                <p className="text-[12px] text-slate-400 max-w-[120px] truncate">
                  {user?.role || 'Safety Controller'}
                </p>
              </div>
              <ChevronDown className="hidden sm:block w-3 h-3 text-slate-400" />
            </button>

            {showProfileMenu && (
              <div
                className="dropdown-content fixed right-3 left-3 top-14 w-auto z-[1200] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-1.5 sm:w-52 sm:z-50 rounded-lg bg-[rgb(var(--n-900))] border border-slate-700/90 shadow-2xl p-1.5 text-xs"
                role="menu"
              >
                <div className="p-2 border-b border-slate-800 mb-1">
                  <p className="font-semibold text-slate-200">{user?.name || 'Er. Poovarasan K'}</p>
                  <p className="text-[12px] text-cyan-400 mt-0.5">{user?.role || 'Safety Controller'}</p>
                  <p className="text-[12px] text-slate-400 font-mono-data mt-0.5">{user?.email || 'admin@terramesh.gov.in'}</p>
                </div>
                <button
                  onClick={() => { onOpenSettings && onOpenSettings(); setShowProfileMenu(false); }}
                  className="flex items-center gap-2 w-full px-2 py-1.5 text-slate-300 hover:bg-slate-800/70 hover:text-white rounded transition-all duration-150 cursor-pointer group"
                  role="menuitem"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400 transition-transform duration-200 group-hover:rotate-45" />
                  <span>Control Settings</span>
                </button>
                <button
                  onClick={() => { logout && logout(); setShowProfileMenu(false); }}
                  className="flex items-center gap-2 w-full px-2 py-1.5 text-red-400 hover:bg-red-950/40 hover:text-red-300 rounded transition-all duration-150 cursor-pointer group"
                  role="menuitem"
                >
                  <LogOut className="w-3.5 h-3.5 text-red-400 transition-transform duration-200 group-hover:translate-x-0.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ParkNet-style Global Search Modal (Ctrl+K) */}
      {showCmdModal && (
        <div
          className="tm-cmd-backdrop"
          onClick={() => setShowCmdModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Global search"
        >
          <div className="tm-cmd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-700">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                ref={cmdInputRef}
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Jump to a screen, sensor, worker, zone, or alert…"
                className="flex-1 bg-transparent border-0 outline-none text-sm text-slate-100 placeholder-slate-400"
              />
              <button
                type="button"
                onClick={() => setShowCmdModal(false)}
                className="tm-icon-btn !w-7 !h-7"
                aria-label="Close search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-2 max-h-[60vh] overflow-y-auto space-y-1">
              {searchResults.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-400">
                  No results for "{globalSearch}"
                </div>
              ) : (
                searchResults.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (item.action) item.action();
                      setShowCmdModal(false);
                    }}
                    className="tm-cmd-row"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${item.badgeColor}`}>
                        {item.type}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-100 truncate">{item.title}</div>
                        <div className="text-xs text-slate-400 truncate">{item.subtitle}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold shrink-0" style={{ color: 'rgb(var(--cu-500))' }}>
                      {item.status}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ParkNet-style Interactive Tutorial Modal */}
      {showTutorial && (
        <div
          className="tm-cmd-backdrop"
          onClick={() => setShowTutorial(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Quick guide"
        >
          <div className="tm-cmd-modal p-6 space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'rgb(var(--cu-500))' }}>
                  Step {tutorialStep + 1} of {TUTORIAL_STEPS.length}
                </span>
                <h2 className="text-xl font-bold text-slate-100 mt-1">
                  {TUTORIAL_STEPS[tutorialStep].title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowTutorial(false)}
                className="tm-icon-btn !w-8 !h-8"
                aria-label="Close guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              {TUTORIAL_STEPS[tutorialStep].body}
            </p>

            {/* Step progress dots */}
            <div className="flex items-center gap-1.5">
              {TUTORIAL_STEPS.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setTutorialStep(idx)}
                  aria-label={`Go to step ${idx + 1}`}
                  className="h-2 rounded-full cursor-pointer transition-all"
                  style={{
                    width: idx === tutorialStep ? '28px' : '8px',
                    background: idx === tutorialStep ? 'rgb(var(--cu-500))' : 'rgb(var(--n-700))',
                  }}
                />
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-700">
              <button
                type="button"
                onClick={() => {
                  const target = TUTORIAL_STEPS[tutorialStep].target;
                  if (onNavigate) onNavigate(target);
                  setShowTutorial(false);
                }}
                className="text-xs font-semibold cursor-pointer"
                style={{ color: 'rgb(var(--cu-500))' }}
              >
                Open this screen →
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={tutorialStep === 0}
                  onClick={() => setTutorialStep(s => Math.max(0, s - 1))}
                  className="px-3 py-1.5 rounded-full border border-slate-700 text-xs font-semibold text-slate-200 disabled:opacity-40 cursor-pointer flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Back
                </button>
                {tutorialStep < TUTORIAL_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setTutorialStep(s => s + 1)}
                    className="px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer flex items-center gap-1"
                    style={{ background: 'rgb(var(--cu-500))', color: 'rgb(var(--on))' }}
                  >
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowTutorial(false)}
                    className="px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer"
                    style={{ background: 'rgb(var(--cu-500))', color: 'rgb(var(--on))' }}
                  >
                    Done
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
