import React, { useState, useRef, useEffect } from 'react';
import { 
  X, AlertOctagon, CheckCircle2, 
  Users, ChevronDown, Radio, Shield, Clock, MapPin, Send
} from 'lucide-react';
import { useMineData } from '../../context/MineDataContext';
import { useAuth } from '../../context/AuthContext';

function TacticalSelect({ label, value, onChange, options, colorClass = 'border-slate-700', valueColorClass = 'text-[rgb(var(--n-100))]' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selected = options.find(o => o.value === value);

  return (
    <div ref={ref} className="relative">
      <label className="block text-[12px] text-slate-400 mb-1 font-semibold uppercase tracking-wider">
        {label}
      </label>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[rgb(var(--n-900))] border ${colorClass} ${valueColorClass} font-medium text-xs outline-none transition-colors hover:border-slate-500 cursor-pointer`}
      >
        <span className="truncate text-left">{selected?.label || value}</span>
        <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute z-[99999] top-full mt-1 w-full rounded-md bg-[rgb(var(--n-900))] border border-slate-700 shadow-2xl overflow-hidden py-1">
          {options.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className={`w-full text-left px-3 py-2 text-xs transition-colors cursor-pointer
                ${value === opt.value
                  ? 'bg-slate-800 text-cyan-400 font-medium'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'}
                flex items-center gap-2`}
            >
              {value === opt.value && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />}
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function EvacuationModal({ isOpen, onClose }) {
  const { evacuation, workers, zones, broadcastEmergency, playAlertSound, lastSyncSeconds } = useMineData();
  const { user } = useAuth();

  const safeRoute = evacuation?.routes?.find(r => r.status === 'SAFE');
  const blockedRoute = evacuation?.routes?.find(r => r.status === 'BLOCKED');
  const defaultZone = evacuation?.target_zone || 'Zone B';
  const defaultRoute = safeRoute?.name || 'Route B (East Airway Drift)';

  const [targetZone, setTargetZone] = useState(defaultZone);
  const [evacRoute, setEvacRoute] = useState(defaultRoute);
  const [musterPoint, setMusterPoint] = useState('Muster Station 02 (Shaft Bottom)');
  const [evacSuccess, setEvacSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dangerWorkers = workers?.filter(w => w.status === 'DANGER') || [];
  const workersAtRisk = evacuation?.workers_at_risk ?? (dangerWorkers.length || 7);
  const timestampNow = new Date().toLocaleTimeString('en-US', { hour12: false }) + ' IST';

  if (!isOpen) return null;

  const handleAuthorizeEvac = () => {
    setIsSubmitting(true);
    playAlertSound('critical');
    broadcastEmergency(targetZone, `CRITICAL EVACUATION ORDER: Personnel in ${targetZone} evacuate immediately via ${evacRoute} to ${musterPoint}.${blockedRoute ? ` ${blockedRoute.name} is BLOCKED.` : ''}`);
    setTimeout(() => {
      setIsSubmitting(false);
      setEvacSuccess(true);
    }, 800);
  };

  const zoneOptions = [
    ...(zones && zones.length
      ? zones.map((z) => {
          const code = z.code || z.name || z.id;
          const count = (workers || []).filter((w) => w.zone === code && w.status === 'DANGER').length;
          return {
            value: code,
            label: count > 0 ? `${code} (${count} at risk)` : `${code}${z.name ? ` · ${z.name}` : ''}`,
          };
        })
      : [
          { value: 'Zone A', label: 'Zone A' },
          { value: 'Zone B', label: `Zone B (${workersAtRisk} at risk)` },
          { value: 'Zone C', label: 'Zone C' },
          { value: 'Zone D', label: 'Zone D' },
        ]),
    { value: 'ALL', label: 'Entire Mine (All Zones)' },
  ];

  const routeOptions = [
    { value: safeRoute?.name || 'Route B (East Airway Drift)', label: safeRoute?.name || 'Route B (East Airway)' },
    { value: 'Refuge Chamber 04', label: 'Refuge Chamber 04' },
  ];

  const musterOptions = [
    { value: 'Muster Station 02 (Shaft Bottom)', label: 'Muster 02 (Shaft Bottom)' },
    { value: 'Surface Headframe Assembly', label: 'Surface Assembly Area' },
  ];

  return (
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/55 font-sans"
      role="dialog"
      aria-modal="true"
      aria-label="Emergency evacuation"
    >
      <div className="relative w-full max-w-xl rounded-[12px] bg-[rgb(var(--n-900))] border border-slate-700 overflow-hidden text-slate-100 flex flex-col max-h-[90vh]">

        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-700 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
              style={{ background: 'rgb(var(--rd-950))', border: '1px solid rgb(var(--rd-800))', color: 'rgb(var(--rd-500))' }}>
              <AlertOctagon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100 leading-tight">
                Evacuation Order
              </h2>
              <p className="text-xs text-slate-400">
                Review zone, safe route, and personnel
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="tm-icon-btn !w-8 !h-8"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Content — concise, airy, scannable */}
        <div className="p-5 overflow-y-auto space-y-5 text-xs">
          {evacSuccess ? (
            <div className="py-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-full mx-auto flex items-center justify-center"
                style={{ background: 'rgb(var(--gr-950))', border: '1px solid rgb(var(--gr-800))', color: 'rgb(var(--gr-500))' }}>
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-100">Evacuation Dispatched</h3>
              <p className="text-xs text-slate-300 max-w-sm mx-auto leading-relaxed">
                Alert sent to <strong>{workersAtRisk} miners</strong> in <strong>{targetZone}</strong> via <strong>{evacRoute}</strong> to <strong>{musterPoint}</strong>.
              </p>
              <button
                onClick={() => { setEvacSuccess(false); onClose(); }}
                className="px-5 py-2 rounded-full text-xs font-bold cursor-pointer"
                style={{ background: 'rgb(var(--gr-500))', color: 'rgb(var(--on))' }}
              >
                Done
              </button>
            </div>
          ) : (
            <>
              {/* Summary row */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-[10px] bg-[rgb(var(--n-950))] border border-slate-700">
                  <span className="text-xs text-slate-400 block">Hazard</span>
                  <span className="text-sm font-bold text-slate-100">Subsidence</span>
                </div>
                <div className="p-3 rounded-[10px] bg-[rgb(var(--n-950))] border border-slate-700">
                  <span className="text-xs text-slate-400 block">Zone</span>
                  <span className="text-sm font-bold" style={{ color: 'rgb(var(--rd-500))' }}>{targetZone}</span>
                </div>
                <div className="p-3 rounded-[10px] bg-[rgb(var(--n-950))] border border-slate-700">
                  <span className="text-xs text-slate-400 block">Miners</span>
                  <span className="text-sm font-bold text-slate-100">{workersAtRisk} at risk</span>
                </div>
              </div>

              {blockedRoute && (
                <div className="px-3.5 py-2.5 rounded-[10px] text-xs font-medium"
                  style={{ background: 'rgb(var(--rd-950))', border: '1px solid rgb(var(--rd-800))', color: 'rgb(var(--rd-500))' }}>
                  Blocked route: <strong>{blockedRoute.name}</strong>
                </div>
              )}

              {/* Plan selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <TacticalSelect label="Zone" value={targetZone} onChange={setTargetZone} options={zoneOptions} />
                <TacticalSelect label="Safe Route" value={evacRoute} onChange={setEvacRoute} options={routeOptions} />
                <TacticalSelect label="Muster Point" value={musterPoint} onChange={setMusterPoint} options={musterOptions} />
              </div>

              {/* Affected workers as compact uniform pills */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" style={{ color: 'rgb(var(--am-500))' }} />
                    Affected Personnel ({workersAtRisk})
                  </span>
                  <span className="font-semibold" style={{ color: 'rgb(var(--gr-500))' }}>Tracked</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(dangerWorkers.length > 0 ? dangerWorkers : [
                    { id: 'W-023', code: 'W-023', name: 'Amit Sen' },
                    { id: 'W-041', code: 'W-041', name: 'Bikram S.' },
                    { id: 'W-015', code: 'W-015', name: 'R. Soren' },
                    { id: 'W-034', code: 'W-034', name: 'M. Das' },
                    { id: 'W-045', code: 'W-045', name: 'K. Nayak' },
                    { id: 'W-062', code: 'W-062', name: 'S. Paul' },
                    { id: 'W-077', code: 'W-077', name: 'A. Ansari' }
                  ]).map((w) => (
                    <span
                      key={w.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[rgb(var(--n-950))] border border-slate-700 text-xs"
                    >
                      <strong className="font-mono-data" style={{ color: 'rgb(var(--rd-500))' }}>{w.code}</strong>
                      <span className="text-slate-300">{w.name}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Dispatch channels summary */}
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-[10px] bg-[rgb(var(--n-950))] border border-slate-700">
                  <span className="text-slate-400 block">Siren</span>
                  <strong className="text-slate-100">110 dB</strong>
                </div>
                <div className="p-2.5 rounded-[10px] bg-[rgb(var(--n-950))] border border-slate-700">
                  <span className="text-slate-400 block">Pagers</span>
                  <strong className="text-slate-100">Cap Lamp</strong>
                </div>
                <div className="p-2.5 rounded-[10px] bg-[rgb(var(--n-950))] border border-slate-700">
                  <span className="text-slate-400 block">SMS</span>
                  <strong className="text-slate-100">Shift Leads</strong>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-700 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-full bg-[rgb(var(--n-950))] border border-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAuthorizeEvac}
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 rounded-full text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  style={{ background: 'rgb(var(--rd-500))', color: 'rgb(var(--on))' }}
                >
                  <Radio className="w-4 h-4" />
                  <span>{isSubmitting ? 'Dispatching…' : 'Authorize Evacuation'}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
