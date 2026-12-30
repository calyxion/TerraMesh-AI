import React from 'react';
import { Siren, AlertTriangle } from 'lucide-react';
import { useMineData } from '../../context/MineDataContext';

export default function CriticalBanner({ onEvacuate }) {
  const { aiRisk, kpis } = useMineData();
  if (aiRisk?.risk_level !== 'CRITICAL') return null;
  const n = kpis?.monitored_workers_risk;
  return (
    <section
      className="flex flex-wrap items-center gap-4 rounded-[12px] px-5 py-4"
      style={{
        background: 'rgb(var(--rd-950))',
        border: '1px solid rgb(var(--rd-800))',
      }}
      role="alert"
    >
      <div className="flex items-center gap-3 flex-1 min-w-[230px]">
        <span
          className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
          style={{ background: 'rgb(var(--rd-500))', color: 'rgb(var(--on))' }}
          aria-hidden="true"
        >
          <AlertTriangle className="w-4 h-4" />
        </span>
        <div>
          <p className="text-lg font-bold leading-tight" style={{ color: 'rgb(var(--rd-500))' }}>
            {typeof n === 'number' ? `${n} miners in the danger area` : 'Critical risk — miner count unavailable'}
          </p>
          <p className="text-xs font-medium mt-0.5" style={{ color: 'rgb(var(--n-300))' }}>
            Immediate evacuation recommended in affected sector
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onEvacuate}
        className="flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold cursor-pointer shrink-0"
        style={{ background: 'rgb(var(--rd-500))', color: 'rgb(var(--on))' }}
      >
        <Siren className="w-4 h-4" aria-hidden="true" />
        <span>Sound evacuation</span>
      </button>
    </section>
  );
}
