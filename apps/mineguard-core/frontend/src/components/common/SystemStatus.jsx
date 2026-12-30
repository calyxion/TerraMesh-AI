import React from 'react';
import { Clock, ShieldCheck, Wifi } from 'lucide-react';
import { useMineData } from '../../context/MineDataContext';

function formatUptime(totalSec = 0) {
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function SystemStatus() {
  const { lastSyncSeconds, uptimeSeconds, isOffline, isSimulating, demoActive } = useMineData();

  // Auto-sync runs every 30s, so only mark stale beyond 35s
  const isStale = !isSimulating && !demoActive && lastSyncSeconds > 35;
  const isLive = !isOffline && !isStale;

  return (
    <div
      role="status"
      aria-label="System telemetry status bar"
      className="h-7 shrink-0 bg-[rgb(var(--n-950))] border-t border-slate-800/80 px-3 lg:px-6 text-xs text-slate-400 flex items-center justify-between gap-3 whitespace-nowrap overflow-x-auto select-none font-sans w-full z-20"
    >
      {/* Left: Operational State & Gateway */}
      <div className="flex items-center gap-3 sm:gap-4 text-[12px] whitespace-nowrap">
        <div className="flex items-center gap-1.5">
          <span
            className="w-2 h-2 rounded-full"
            style={{
              background: isOffline
                ? 'rgb(var(--rd-500))'
                : (isSimulating || demoActive || isStale)
                ? 'rgb(var(--am-500))'
                : 'rgb(var(--gr-500))',
            }}
            aria-hidden="true"
          />
          <span className="font-semibold text-slate-300">
            {isOffline
              ? 'OFFLINE — CACHED DATA'
              : (isSimulating || demoActive)
              ? 'SIMULATION ACTIVE'
              : isStale
              ? 'SYNC DELAYED'
              : 'SYSTEM LIVE'}
          </span>
        </div>

        <div className="hidden md:flex items-center gap-1.5 text-slate-400 border-l border-slate-800 pl-3">
          <Wifi className="w-3 h-3 text-slate-400" aria-hidden="true" />
          <span>Mesh Gateway:</span>
          <span className="text-slate-300 font-mono-data text-[12px]">GW-JH-01</span>
        </div>
      </div>

      {/* Right: 30s Auto-Sync & Real Session Uptime */}
      <div className="flex items-center gap-3 sm:gap-5 text-[12px]">
        <div className="flex items-center gap-1.5 text-slate-300" title="Auto-syncs every 30 seconds">
          <Clock className="w-3 h-3" style={{ color: 'rgb(var(--cu-500))' }} aria-hidden="true" />
          <span>Sync:</span>
          <span className="font-bold font-mono-data text-[12px]" style={{ color: 'rgb(var(--cu-500))' }}>
            {lastSyncSeconds}s ago
          </span>
          <span className="hidden sm:inline text-[11px] text-slate-500">(30s)</span>
        </div>

        <div className="flex items-center gap-1.5 text-slate-300 border-l border-slate-800 pl-3">
          <ShieldCheck className="w-3 h-3" style={{ color: 'rgb(var(--gr-500))' }} aria-hidden="true" />
          <span>Uptime:</span>
          <span className="font-bold font-mono-data text-[12px]" style={{ color: 'rgb(var(--gr-500))' }}>
            {formatUptime(uptimeSeconds)}
          </span>
        </div>
      </div>
    </div>
  );
}
