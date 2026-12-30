import React, { useState } from 'react';
import {
  BrainCircuit, TrendingUp, TrendingDown, Minus,
  ChevronDown, ChevronUp, CheckCircle2, ShieldCheck, Activity, Layers
} from 'lucide-react';
import { useMineData } from '../../context/MineDataContext';
import DataBadge from '../common/DataBadge';

function ArcGauge({ percent, color }) {
  const R = 64;
  const cx = 80, cy = 80;
  const startAngle = -210;
  const endAngle = 30;
  const totalArc = endAngle - startAngle;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const arcX = (angle) => cx + R * Math.cos(toRad(angle));
  const arcY = (angle) => cy + R * Math.sin(toRad(angle));

  const bgEnd = endAngle;
  const fgEnd = startAngle + (Math.max(0, Math.min(100, percent)) / 100) * totalArc;

  const bgPath = `M ${arcX(startAngle)} ${arcY(startAngle)} A ${R} ${R} 0 1 1 ${arcX(bgEnd)} ${arcY(bgEnd)}`;
  const fgPath = fgEnd > startAngle
    ? `M ${arcX(startAngle)} ${arcY(startAngle)} A ${R} ${R} 0 ${(fgEnd - startAngle) > 180 ? 1 : 0} 1 ${arcX(fgEnd)} ${arcY(fgEnd)}`
    : '';

  return (
    <svg viewBox="0 0 160 124" className="w-40 mx-auto overflow-visible" aria-label={`Risk gauge: ${percent}%`}>
      {/* Background track */}
      <path d={bgPath} fill="none" stroke="rgb(var(--n-800))" strokeWidth="10" strokeLinecap="round" />
      {/* Clean flat foreground arc — zero glow */}
      {fgPath && (
        <path d={fgPath} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" />
      )}
      {/* Endpoint dot */}
      {fgPath && (
        <circle cx={arcX(fgEnd)} cy={arcY(fgEnd)} r="5" fill={color} />
      )}
    </svg>
  );
}

const FACTOR_META = {
  tilt_change: {
    title: 'Ground tilt',
    description: 'Borehole tilt sensors detect angular strata shift.',
    shortDesc: 'Higher than normal',
  },
  displacement_rate: {
    title: 'Displacement rate',
    description: 'Extensometers measure progressive ground shift rate.',
    shortDesc: 'Increasing rate',
  },
  crack_widening: {
    title: 'Surface fissure width',
    description: 'Crack gauge telemetry indicates dilation along shear plane.',
    shortDesc: 'Dilating',
  },
  vibration: {
    title: 'Acoustic micro-seismicity',
    description: 'Geophones detect micro-fracturing vibrations.',
    shortDesc: 'Elevated frequency',
  },
  historical_trend: {
    title: 'Historical void interaction',
    description: 'Overlay with abandoned seam panel workings.',
    shortDesc: 'Correlated pattern',
  },
};

export default function AIRiskPanel() {
  const { aiRisk, lastSyncSeconds } = useMineData();
  const [showTechnical, setShowTechnical] = useState(false);
  const [expandedFactor, setExpandedFactor] = useState(null);

  const riskScore   = aiRisk?.current_risk_score ?? 87;
  const confidence  = aiRisk?.ai_confidence ?? 94.7;
  const trend       = aiRisk?.trend_percentage ?? 18;
  const prediction  = aiRisk?.prediction ?? 'Strata deformation increasing along Zone B fault plane.';

  const rawFactors = aiRisk?.factors || {
    tilt_change: 32,
    displacement_rate: 27,
    crack_widening: 18,
    vibration: 10,
    historical_trend: 13,
  };

  const factors = Object.entries(rawFactors)
    .map(([key, val]) => ({
      key,
      weight: Number(val),
      ...(FACTOR_META[key] || {
        title: key.replace(/_/g, ' '),
        description: 'Anomaly detected in this metric.',
        shortDesc: 'Elevated',
      }),
    }))
    .sort((a, b) => b.weight - a.weight)
    .map((f, i) => ({ ...f, rank: i + 1 }));

  const isCritical = riskScore >= 75;
  const isWarning  = riskScore >= 50 && riskScore < 75;

  const riskColor = isCritical ? 'rgb(var(--rd-500))' : (isWarning ? 'rgb(var(--am-500))' : 'rgb(var(--gr-500))');
  const riskLabel = isCritical ? 'Critical' : (isWarning ? 'Warning' : 'Nominal');
  const dataQuality = lastSyncSeconds <= 5 ? 'LIVE (verified)' : 'STALE (degraded)';

  const TrendIcon = trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : Minus;

  return (
    <div className="relative overflow-hidden rounded-[12px] h-full flex flex-col font-sans text-slate-100 bg-[rgb(var(--n-900))] border border-slate-700">
      {/* Header */}
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-700">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-lg" style={{ background: 'rgb(var(--cu-500) / 0.08)', border: '1px solid rgb(var(--cu-500) / 0.2)' }}>
            <BrainCircuit className="w-3.5 h-3.5" style={{ color: 'rgb(var(--cu-500))' }} />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-200">
            Predictive Risk Assessment
          </h3>
          <DataBadge variant="model" />
        </div>
        <div className="flex items-center gap-2 text-[12px]">
          <span className="text-slate-500">Confidence</span>
          <span className="font-mono-data font-black text-sm" style={{ color: 'rgb(var(--cu-500))' }}>{confidence}%</span>
          <span className="px-1.5 py-0.5 rounded text-[12px] font-bold"
            style={{ background: 'rgb(var(--gr-500) / 0.1)', border: '1px solid rgb(var(--gr-500) / 0.25)', color: 'rgb(var(--gr-500))' }}>
            {dataQuality}
          </span>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Gauge + Context row — generous padding, zero clipping, zero glow */}
        <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-[12px] bg-[rgb(var(--n-950))] border border-slate-700">
          <div className="relative shrink-0 w-40 h-[124px] flex items-center justify-center">
            <ArcGauge percent={riskScore} color={riskColor} />
            <div className="absolute inset-0 flex flex-col items-center justify-center pt-5 pointer-events-none">
              <div className="relative inline-flex items-baseline justify-center">
                <span className="tm-kpi-num text-4xl font-bold leading-none tabular-nums" style={{ color: riskColor }}>
                  {riskScore}
                </span>
                <span className="absolute left-full bottom-0.5 ml-0.5 text-sm font-bold text-slate-400 leading-none">%</span>
              </div>
              <span className="text-[12px] uppercase font-bold mt-1.5 tracking-wider text-center" style={{ color: riskColor }}>
                {riskLabel}
              </span>
            </div>
          </div>

          <div className="flex-1 min-w-0 space-y-2.5 text-xs w-full">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-slate-400 text-xs font-medium">24h Forecast:</span>
              <span className={`font-bold flex items-center gap-1 tabular-nums text-sm ${trend > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                <TrendIcon className="w-4 h-4" />
                {trend > 0 ? `+${trend}%` : `${trend}%`}
              </span>
              <span className="text-slate-500 text-xs">
                {trend > 0 ? '(Increasing)' : '(Stable)'}
              </span>
            </div>
            <p className="text-slate-300 leading-relaxed text-xs border-l-2 pl-3"
              style={{ borderColor: riskColor }}>
              {prediction}
            </p>
          </div>
        </div>

        {/* Evidence Factors */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[12px] font-bold uppercase tracking-widest text-slate-500">
              Evidence Factors
            </span>
            <button
              onClick={() => setShowTechnical(!showTechnical)}
              className="text-[12px] font-semibold cursor-pointer flex items-center gap-1 transition-colors hover:text-cyan-300"
              style={{ color: 'rgb(var(--cu-500))' }}
            >
              {showTechnical ? 'Collapse' : 'AI Model Details'}
              {showTechnical ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          </div>

          {showTechnical && (
            <div className="p-2.5 mb-3 rounded-lg text-[12px] font-mono-data space-y-1"
              style={{ background: 'rgb(var(--cu-500) / 0.04)', border: '1px solid rgb(var(--cu-500) / 0.1)', color: 'rgb(var(--n-400))' }}
            >
              <div>Model: <span style={{ color: 'rgb(var(--cu-500))' }}>XGBoost v4.2</span> · InSAR Geodetic Fusion</div>
              <div className="text-slate-600">Zone B Panel 17-B · Realtime Sampling Rate: 1000ms</div>
            </div>
          )}

          <div className="space-y-2">
            {factors.slice(0, 3).map((factor) => {
              const barColor = factor.rank === 1 ? riskColor : (factor.rank === 2 ? 'rgb(var(--am-500))' : 'rgb(var(--cu-500))');
              return (
                <div
                  key={factor.key}
                  className="rounded-lg overflow-hidden cursor-pointer transition-all duration-200 group"
                  style={{
                    background: 'rgb(var(--n-100) / 0.02)',
                    border: expandedFactor === factor.key ? `1px solid color-mix(in srgb, ${barColor} 25%, transparent)` : '1px solid rgb(var(--n-100) / 0.04)',
                  }}
                  onClick={() => setExpandedFactor(expandedFactor === factor.key ? null : factor.key)}
                >
                  <div className="flex items-center gap-3 px-3 py-2.5">
                    <span className="text-[12px] font-black font-mono-data w-4 text-center shrink-0"
                      style={{ color: barColor }}>
                      #{factor.rank}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-semibold text-slate-200 truncate">{factor.title}</span>
                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                          <span className="text-xs font-black font-mono-data" style={{ color: barColor }}>{factor.weight}%</span>
                          <ChevronDown className={`w-3 h-3 text-slate-600 transition-transform duration-200 ${expandedFactor === factor.key ? 'rotate-180' : ''}`} />
                        </div>
                      </div>
                      {/* Static flat progress bar */}
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgb(var(--n-800))' }}>
                        <div className="h-full rounded-full"
                          style={{
                            width: `${factor.weight}%`,
                            background: barColor
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  {expandedFactor === factor.key && (
                    <div className="px-3 pb-2.5 pt-0 text-[12px] text-slate-400 border-t"
                      style={{ borderColor: `color-mix(in srgb, ${barColor} 13%, transparent)` }}>
                      <span className="text-[12px] font-semibold uppercase tracking-wide mr-1" style={{ color: barColor }}>
                        {factor.shortDesc}
                      </span>
                      — {factor.description}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}
