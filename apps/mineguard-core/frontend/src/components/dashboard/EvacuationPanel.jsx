import React from 'react';
import { 
  Navigation, CheckCircle2, XCircle, Users, Radio, ShieldAlert
} from 'lucide-react';
import { useMineData } from '../../context/MineDataContext';

export default function EvacuationPanel({ onOpenEvacuationModal, onOpenMapRoute }) {
  const { evacuation } = useMineData();

  const targetZone = evacuation?.target_zone || 'Zone B';
  const workersAtRisk = evacuation?.workers_at_risk ?? 7;
  const recommendedRoute = evacuation?.routes?.find(r => r.status === 'SAFE') || evacuation?.routes?.[1];
  const blockedRoute = evacuation?.routes?.find(r => r.status === 'BLOCKED') || evacuation?.routes?.[0];
  const isDanger = workersAtRisk > 0 || blockedRoute;

  return (
    <div className="relative overflow-hidden rounded-[12px] h-full flex flex-col justify-between text-xs text-slate-100 bg-[rgb(var(--n-900))] border border-slate-700">
      <div className="p-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3"
          style={{ borderBottom: '1px solid rgb(var(--n-100) / 0.05)' }}
        >
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg"
              style={isDanger
                ? { background: 'rgb(var(--rd-500) / 0.1)', border: '1px solid rgb(var(--rd-500) / 0.25)' }
                : { background: 'rgb(var(--gr-500) / 0.1)', border: '1px solid rgb(var(--gr-500) / 0.25)' }
              }
            >
              <Navigation className="w-4 h-4" style={{ color: isDanger ? 'rgb(var(--rd-500))' : 'rgb(var(--gr-500))' }} />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-200">
                Evacuation Escalation
              </h3>
              <p className="text-[12px] text-slate-500 mt-0.5">
                Autonomous Corridor Guidance
              </p>
            </div>
          </div>
          {isDanger && (
            <span className="px-2 py-1 rounded-md text-[12px] font-black tracking-widest animate-soft-pulse"
              style={{ background: 'rgb(var(--rd-500) / 0.12)', border: '1px solid rgb(var(--rd-500) / 0.35)', color: 'rgb(var(--rd-500))' }}>
              ACTION REQUIRED
            </span>
          )}
        </div>

        {/* Status Grid */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="p-2.5 rounded-lg"
            style={{ background: 'rgb(var(--rd-500) / 0.06)', border: '1px solid rgb(var(--rd-500) / 0.15)' }}
          >
            <span className="text-[12px] uppercase block font-bold tracking-wider text-slate-500 mb-1">Affected Sector</span>
            <span className="text-base font-black font-mono-data" style={{ color: 'rgb(var(--rd-500))', letterSpacing: '-0.02em' }}>
              {targetZone}
            </span>
          </div>

          <div className="p-2.5 rounded-lg"
            style={{ background: 'rgb(var(--am-500) / 0.06)', border: '1px solid rgb(var(--am-500) / 0.15)' }}
          >
            <span className="text-[12px] uppercase block font-bold tracking-wider text-slate-500 mb-1">Workers at Risk</span>
            <span className="text-base font-black font-mono-data" style={{ color: 'rgb(var(--am-500))', letterSpacing: '-0.02em' }}>
              {workersAtRisk}
              <span className="text-xs font-semibold text-slate-500 ml-1">miners</span>
            </span>
          </div>
        </div>

        {/* Corridor Status */}
        <div className="rounded-lg overflow-hidden"
          style={{ background: 'rgb(var(--n-800) / 0.25)', border: '1px solid rgb(var(--n-100) / 0.04)' }}
        >
          <div className="flex items-center justify-between px-3 py-2.5">
            <span className="text-[12px] text-slate-500 font-medium">Safe Corridor</span>
            <span className="font-bold text-[12px] flex items-center gap-1.5" style={{ color: 'rgb(var(--gr-500))' }}>
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {recommendedRoute ? recommendedRoute.name : 'Route B (East Airway)'}
            </span>
          </div>
          <div className="flex items-center justify-between px-3 py-2.5"
            style={{ borderTop: '1px solid rgb(var(--n-100) / 0.04)' }}
          >
            <span className="text-[12px] text-slate-500 font-medium">Hazard Obstruction</span>
            <span className="font-bold text-[12px] flex items-center gap-1.5"
              style={{ color: blockedRoute ? 'rgb(var(--rd-500))' : 'rgb(var(--n-500))' }}>
              {blockedRoute ? (
                <>
                  <XCircle className="w-3.5 h-3.5 shrink-0" />
                  {blockedRoute.name} (Blocked)
                </>
              ) : 'None'}
            </span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="px-4 pb-4 space-y-2">
        <button
          onClick={onOpenEvacuationModal}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-[10px] text-xs font-bold tracking-wider cursor-pointer"
          style={{
            background: 'rgb(var(--rd-950))',
            border: '1px solid rgb(var(--rd-800))',
            color: 'rgb(var(--rd-500))',
          }}
        >
          <Radio className="w-3.5 h-3.5 shrink-0" />
          <span>Review Evacuation Plan</span>
          <ShieldAlert className="w-3.5 h-3.5 ml-auto shrink-0" />
        </button>

        <button
          onClick={onOpenMapRoute}
          className="w-full py-1.5 text-center text-[12px] font-semibold cursor-pointer transition-colors hover:text-cyan-300"
          style={{ color: 'rgb(var(--cu-500))' }}
        >
          Inspect Corridors on GIS Map →
        </button>
      </div>
    </div>
  );
}
