import React, { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  MapPin,
  Cpu,
  Users,
  BrainCircuit,
  BellRing,
  Navigation,
  Box,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  Radio,
  X
} from 'lucide-react';
import { useMineData } from '../../context/MineDataContext';

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  isCollapsed, 
  setIsCollapsed, 
  onOpenBroadcast,
  isMobileOpen,
  setIsMobileOpen
}) {
  const { alerts, sensors, workers, kpis } = useMineData();
  const { t } = useTranslation();
  const navRef = useRef(null);
  const btnRefs = useRef({});
  const [pillPos, setPillPos] = useState({ y: 0, h: 36, ready: false });

  useLayoutEffect(() => {
    const update = () => {
      const btn = btnRefs.current[activeTab];
      const nav = navRef.current;
      if (!btn || !nav) return;
      const btnRect = btn.getBoundingClientRect();
      const navRect = nav.getBoundingClientRect();
      if (btnRect.height === 0) return;
      setPillPos({
        y: btnRect.top - navRect.top + nav.scrollTop,
        h: btnRect.height,
        ready: true,
      });
    };
    update();
    const raf = requestAnimationFrame(update);
    const settle = setTimeout(update, 360);
    const ro = typeof ResizeObserver !== 'undefined' && navRef.current ? new ResizeObserver(update) : null;
    if (ro && navRef.current) ro.observe(navRef.current);
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(settle);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [activeTab, isCollapsed]);

  const criticalCount = (alerts || []).filter(a => a.severity === 'CRITICAL' && !a.acknowledged).length;

  // Live sensor badge: online / total
  const totalSensors = sensors?.length ?? kpis?.active_sensors_total ?? 48;
  const onlineSensors = sensors?.filter(s => s.status !== 'OFFLINE').length ?? kpis?.active_sensors_online ?? totalSensors;
  const sensorBadge = `${onlineSensors}/${totalSensors}`;

  // Live workers badge: total monitored
  const totalWorkers = workers?.length ?? kpis?.monitored_workers_total ?? 126;
  const workersBadge = `${totalWorkers}`;

  const navigationSections = [
    {
      heading: t('nav_sections.operations', 'Operations'),
      items: [
        { id: 'dashboard', label: t('nav.dashboard', 'Overview'), icon: LayoutDashboard },
        { id: 'map', label: t('nav.map', 'Live Mine Map'), icon: MapPin },
        { id: 'digital-twin', label: t('nav.digital_twin', 'Digital Twin'), icon: Box },
      ]
    },
    {
      heading: t('nav_sections.monitoring', 'Monitoring'),
      items: [
        { id: 'sensors', label: t('nav.sensors', 'Sensors'), icon: Cpu, badge: sensorBadge },
        { id: 'workers', label: t('nav.workers', 'Workers'), icon: Users, badge: workersBadge },
      ]
    },
    {
      heading: t('nav_sections.intelligence', 'Intelligence'),
      items: [
        { id: 'prediction', label: t('nav.prediction', 'Risk Prediction'), icon: BrainCircuit },
      ]
    },
    {
      heading: t('nav_sections.safety', 'Safety'),
      items: [
        { 
          id: 'alerts', 
          label: t('nav.alerts', 'Alerts'), 
          icon: BellRing, 
          badge: criticalCount > 0 ? `${criticalCount} Crit` : undefined,
          badgeColor: 'bg-red-950/70 text-red-400 border-red-800/80 font-bold'
        },
        { id: 'evacuation', label: t('nav.evacuation', 'Evacuation'), icon: Navigation },
        { id: 'broadcasts', label: t('nav.broadcasts', 'Broadcasts'), icon: Radio },
      ]
    },
    {
      heading: t('nav_sections.system', 'System'),
      items: [
        { id: 'reports', label: t('nav.reports', 'Reports'), icon: FileText },
        { id: 'settings', label: t('nav.settings', 'Settings'), icon: Settings },
      ]
    }
  ];

  const handleSelectNav = (id) => {
    setActiveTab(id);
    if (setIsMobileOpen) {
      setIsMobileOpen(false);
    }
  };

  const navContent = (
    <div className="flex flex-col h-full select-none">
      {/* Sidebar Header / Collapse Toggle */}
      <div className="flex items-center justify-between px-3 py-3 border-b border-slate-800/80 shrink-0 h-12">
        {!isCollapsed ? (
          <span className="text-[12px] font-semibold tracking-wider text-slate-400 uppercase">
            Operations Menu
          </span>
        ) : (
          <span className="w-4" />
        )}
        
        {/* Toggle Button for Desktop */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden md:flex p-1.5 rounded bg-[rgb(var(--n-900))] border border-slate-700/80 text-slate-400 hover:text-white hover:border-cyan-600/50 hover:bg-cyan-950/30 transition-all duration-200 cursor-pointer btn-press"
          title={isCollapsed ? "Expand sidebar (Ctrl+B)" : "Collapse sidebar (Ctrl+B)"}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed
            ? <ChevronRight className="w-3.5 h-3.5 transition-transform duration-200" />
            : <ChevronLeft  className="w-3.5 h-3.5 transition-transform duration-200" />
          }
        </button>

        {/* Close Button for Mobile Drawer */}
        <button
          onClick={() => setIsMobileOpen && setIsMobileOpen(false)}
          className="md:hidden p-1.5 rounded bg-[rgb(var(--n-900))] border border-slate-700 text-slate-400 hover:text-white"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav 
        ref={navRef}
        className="tm-sidebar-nav flex-1 overflow-y-auto py-3 px-2 space-y-3 focus:outline-none"
        aria-label="Sidebar Navigation"
      >
        {pillPos.ready && (
          <div
            aria-hidden="true"
            className="tm-nav-pill"
            style={{
              height: `${pillPos.h}px`,
              transform: `translateY(${pillPos.y}px)`,
            }}
          />
        )}
        {navigationSections.map((sec) => (
          <div key={sec.heading} className="space-y-1">
            {!isCollapsed && (
              <div className="relative z-10 px-3 py-1 text-[12px] font-bold tracking-wider text-slate-500 uppercase">
                {sec.heading}
              </div>
            )}

            {sec.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  ref={(el) => { btnRefs.current[item.id] = el; }}
                  onClick={() => handleSelectNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`tm-nav-btn w-full h-9 flex items-center gap-2.5 px-3 text-xs group cursor-pointer ${
                    isCollapsed ? 'justify-center px-0' : ''
                  } ${isActive ? 'is-active' : ''}`}
                  title={isCollapsed ? item.label : undefined}
                >
                  <Icon
                    className="w-4 h-4 shrink-0"
                    strokeWidth={isActive ? 2.2 : 1.9}
                    aria-hidden="true"
                  />

                  {!isCollapsed && (
                    <span className="truncate text-left flex-1">
                      {item.label}
                    </span>
                  )}

                  {!isCollapsed && item.badge && (
                    <span className={`px-1.5 py-0.5 rounded-full border text-[12px] font-mono-data shrink-0 ${
                      isActive
                        ? 'tm-nav-badge-active'
                        : (item.badgeColor || 'bg-slate-800/60 text-slate-400 border-slate-700/60')
                    }`}>
                      {item.badge}
                    </span>
                  )}

                  {/* Tooltip in collapsed state */}
                  {isCollapsed && (
                    <div
                      role="tooltip"
                      className="dropdown-content absolute left-full ml-2 px-2.5 py-1.5 bg-[rgb(var(--n-900))] border border-slate-700/80 text-slate-100 text-xs rounded-md whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity duration-150 z-50"
                    >
                      {item.label}
                      {item.badge && <span className="ml-1.5 text-cyan-400">({item.badge})</span>}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Emergency Operational Dispatch Action */}
      <div className="p-2.5 shrink-0 border-t border-slate-700 bg-[rgb(var(--n-900))]">
        <button
          onClick={() => {
            if (onOpenBroadcast) onOpenBroadcast();
            if (setIsMobileOpen) setIsMobileOpen(false);
          }}
          className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            isCollapsed ? 'px-1' : 'px-2.5'
          }`}
          style={{
            background: 'rgb(var(--rd-950))',
            border: '1px solid rgb(var(--rd-800))',
            color: 'rgb(var(--rd-500))',
          }}
          title={t('common.emergency_dispatch', 'Emergency Dispatch')}
          aria-label={t('common.emergency_dispatch', 'Emergency Dispatch')}
        >
          <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {!isCollapsed && <span>{t('common.emergency_dispatch', 'Emergency Dispatch')}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop In-flow Sidebar */}
      <aside
        aria-label="Primary Navigation"
        className={`tm-sidebar hidden md:flex shrink-0 flex-col z-20 h-full ${
          isCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        {navContent}
      </aside>

      {/* Mobile Drawer Navigation (Tablet / Mobile < 768px) */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
        >
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/50"
            onClick={() => setIsMobileOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer Content */}
          <div className="relative w-64 max-w-[80vw] bg-[rgb(var(--n-900))] border-r border-slate-700 h-full z-10 flex flex-col">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
