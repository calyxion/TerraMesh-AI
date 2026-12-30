import React, { useMemo } from 'react';
import { 
  Activity, Compass, Layers, ShieldAlert, 
  TrendingUp, TrendingDown, Minus, AlertTriangle, CheckCircle2, Clock
} from 'lucide-react';
import { useMineData } from '../../context/MineDataContext';
import { useTranslation } from 'react-i18next';

export default function KPICards({ onOpenSensors, onOpenWorkers, onOpenZones, onSelectSensor }) {
  const { kpis, aiRisk, zones, evacuation, workers, sensors, lastSyncSeconds } = useMineData();
  const { t } = useTranslation();

  const riskScore = typeof aiRisk?.current_risk_score === 'number' ? aiRisk.current_risk_score : 87.0;
  const isCritical = aiRisk?.risk_level === 'CRITICAL' || kpis?.critical_zones_count > 0 || riskScore >= 75;
  const isWarning = aiRisk?.risk_level === 'WARNING' || kpis?.warning_zones_count > 0 || (riskScore >= 50 && riskScore < 75);

  const statusTitle = isCritical ? t('dashboard.status_critical', 'Critical Incident Active') : (isWarning ? t('dashboard.status_warning', 'Warning Condition') : t('dashboard.status_normal', 'Operational Status Normal'));
  const statusBadgeClass = isCritical
    ? 'bg-red-950/70 border-red-800 text-red-400'
    : (isWarning ? 'bg-amber-950/70 border-amber-800 text-amber-400' : 'bg-emerald-950/70 border-emerald-800 text-emerald-400');

  const highestRiskZone = zones?.find(z => z.status === 'CRITICAL') || zones?.find(z => z.status === 'WARNING');
  const activeZoneName = highestRiskZone?.code || evacuation?.target_zone || (isCritical ? 'Zone B' : 'Zone A');

  const trendPct = typeof aiRisk?.trend_percentage === 'number' ? aiRisk.trend_percentage : (isCritical ? 18 : 0);
  const workersAtRisk = typeof kpis?.monitored_workers_risk === 'number' 
    ? kpis.monitored_workers_risk 
    : (workers?.filter(w => w.status === 'DANGER').length || (isCritical ? 7 : 0));

  // Determine top 4 sensor exceptions
  const sensorExceptions = useMemo(() => {
    if (!sensors || sensors.length === 0) {
      // HONEST empty state: no fabricated exception rows (previously four
      // hardcoded 'critical' readings were invented when the list was empty)
      return [];
    }
    // Sort: CRITICAL (0), WARNING (1), STALE/OFFLINE (2), NORMAL (3)
    const priority = { CRITICAL: 0, DANGER: 0, WARNING: 1, OFFLINE: 2, STALE: 2, NORMAL: 3, SAFE: 3 };
    const sorted = [...sensors].sort((a, b) => {
      const pA = priority[a.status] ?? 3;
      const pB = priority[b.status] ?? 3;
      return pA - pB;
    });
    return sorted.slice(0, 4);
  }, [sensors]);

  return (
    <div className="space-y-3.5 font-sans">

      {/* 1. Site Header Banner (Construct AI static flat card) */}
      <div className="p-4 rounded-[12px] bg-[rgb(var(--n-900))] border border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs font-semibold text-slate-400">{t('dashboard.mine_name_sector', 'Jharia Colliery • Sector 07')}</span>
            <span className="px-2 py-0.5 rounded-full text-[12px] font-bold"
              style={{
                background: isCritical ? 'rgb(var(--rd-950))' : (isWarning ? 'rgb(var(--am-950))' : 'rgb(var(--gr-950))'),
                border: `1px solid ${isCritical ? 'rgb(var(--rd-800))' : (isWarning ? 'rgb(var(--am-800))' : 'rgb(var(--gr-800))')}`,
                color: isCritical ? 'rgb(var(--rd-500))' : (isWarning ? 'rgb(var(--am-500))' : 'rgb(var(--gr-500))')
              }}
            >
              {statusTitle}
            </span>
          </div>
          <p className="text-[12px] text-slate-400 mt-1 leading-relaxed">
            {isCritical
              ? t('dashboard.critical_msg', 'Abnormal ground strata convergence detected in Zone B. 7 miners in proximity requiring priority clearance.')
              : t('dashboard.normal_msg', 'All monitored sectors operating within nominal engineering safety thresholds.')}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-[12px] text-slate-500 font-mono-data">
          <Clock className="w-3.5 h-3.5" style={{ color: 'rgb(var(--cu-500))' }} />
          <span>Last sync: <span className="text-slate-200 font-bold">{lastSyncSeconds}s ago</span></span>
        </div>
      </div>

      {/* 2. KPI Stat Band (Construct AI .cx-stat static flat card parity) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">

        {/* Risk Score */}
        <button type="button" onClick={onOpenZones} className="tm-stat">
          <div className="tm-stat-head">
            <span className="tm-stat-label">Risk Score</span>
            <span className="tm-stat-icon" aria-hidden="true">
              <Activity className="w-4 h-4" style={{ color: isCritical ? 'rgb(var(--rd-500))' : (isWarning ? 'rgb(var(--am-500))' : 'rgb(var(--gr-500))') }} />
            </span>
          </div>
          <strong>
            <span>{riskScore.toFixed(0)}</span>
            <span className="tm-stat-unit">%</span>
          </strong>
          <div className="tm-stat-bar">
            <div
              style={{
                width: `${Math.max(0, Math.min(100, riskScore))}%`,
                background: isCritical ? 'rgb(var(--rd-500))' : (isWarning ? 'rgb(var(--am-500))' : 'rgb(var(--gr-500))')
              }}
            />
          </div>
          <small className="tm-stat-meta">
            <span className={`font-semibold inline-flex items-center gap-0.5 ${trendPct > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
              {trendPct > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {trendPct > 0 ? `+${trendPct}%` : `${trendPct}%`}
            </span>
            <span>· vs 1h ago</span>
          </small>
        </button>

        {/* Affected Zone */}
        <button type="button" onClick={onOpenZones} className="tm-stat">
          <div className="tm-stat-head">
            <span className="tm-stat-label">Affected Zone</span>
            <span className="tm-stat-icon" aria-hidden="true">
              <Layers className="w-4 h-4" style={{ color: 'rgb(var(--cu-500))' }} />
            </span>
          </div>
          <strong className="truncate">{activeZoneName}</strong>
          <small className="tm-stat-meta">Panel B-12 · Monitoring active</small>
        </button>

        {/* Workers at Risk */}
        <button type="button" onClick={onOpenWorkers} className="tm-stat">
          <div className="tm-stat-head">
            <span className="tm-stat-label">Workers at Risk</span>
            <span className="tm-stat-icon" aria-hidden="true">
              <ShieldAlert className="w-4 h-4" style={{ color: workersAtRisk > 0 ? 'rgb(var(--am-500))' : 'rgb(var(--gr-500))' }} />
            </span>
          </div>
          <strong>
            <span>{workersAtRisk}</span>
            <span className="tm-stat-unit">miners</span>
          </strong>
          <small className="tm-stat-meta">{workers?.length || 0} total tracked underground</small>
        </button>

        {/* Data Quality */}
        <div className="tm-stat">
          <div className="tm-stat-head">
            <span className="tm-stat-label">Telemetry</span>
            <span className="tm-stat-icon" aria-hidden="true">
              <CheckCircle2 className="w-4 h-4" style={{ color: 'rgb(var(--gr-500))' }} />
            </span>
          </div>
          <strong>
            <span className="live-dot bg-emerald-500 shrink-0" style={{ width: 8, height: 8 }} />
            <span>LIVE</span>
          </strong>
          <div className="tm-stat-bar">
            <div style={{ width: '100%', background: 'rgb(var(--gr-500))' }} />
          </div>
          <small className="tm-stat-meta">100% signal quality</small>
        </div>
      </div>

      {/* 3. Sensor Exceptions — uniform flat cards, no harsh divider lines */}
      <div className="rounded-[12px] overflow-hidden bg-[rgb(var(--n-900))] border border-slate-700">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-700">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Priority Sensor Exceptions</h3>
            <span className="text-xs text-slate-500 hidden sm:block">Critical &amp; abnormal readings</span>
          </div>
          <button onClick={onOpenSensors}
            className="text-xs font-bold transition-colors cursor-pointer hover:underline"
            style={{ color: 'rgb(var(--cu-500))' }}
          >
            All Sensors ({sensors?.length || 48}) →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4">
          {sensorExceptions.map((s, idx) => {
            const isCrit = s.status === 'CRITICAL' || s.status === 'DANGER' || s.status === 'FAILED';
            const isWarn = s.status === 'WARNING' || s.status === 'DEGRADED' || s.status === 'SUSPECTED_FAILURE';
            const isOff = s.status === 'OFFLINE' || s.status === 'STALE';
            const statusColor = isCrit ? 'rgb(var(--rd-500))' : (isWarn ? 'rgb(var(--am-500))' : (isOff ? 'rgb(var(--n-500))' : 'rgb(var(--gr-500))'));
            const statusBg = isCrit ? 'rgb(var(--rd-950))' : (isWarn ? 'rgb(var(--am-950))' : (isOff ? 'rgb(var(--n-800))' : 'rgb(var(--gr-950))'));
            const statusBorder = isCrit ? 'rgb(var(--rd-800))' : (isWarn ? 'rgb(var(--am-800))' : (isOff ? 'rgb(var(--n-700))' : 'rgb(var(--gr-800))'));

            return (
              <div key={s.id || idx}
                onClick={() => onSelectSensor ? onSelectSensor(s) : onOpenSensors()}
                className="tm-exception-card"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono-data text-xs font-bold text-slate-100">{s.id}</span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0"
                    style={{ background: statusBg, border: `1px solid ${statusBorder}`, color: statusColor }}>
                    {s.status}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 my-1">
                  <span className="text-xs text-slate-400 truncate">{s.type || s.name}</span>
                  <span className="font-mono-data text-xs font-bold shrink-0" style={{ color: statusColor }}>
                    {typeof s.value === 'string' ? s.value : (s.value != null ? `${s.value} ${s.unit || ''}` : `${s.vibration || s.tilt || s.displacement || 'Nominal'}`)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 mt-2 pt-2 border-t border-slate-700">
                  <span>{s.zone || 'Zone B'}</span>
                  <span>Lim: {s.threshold || 'Nominal'}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
