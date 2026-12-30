import React from 'react';

export default function MinerSafetyCultureCard() {
  return (
    <div className="relative rounded-[12px] border border-slate-700 overflow-hidden bg-[rgb(var(--n-900))] min-h-[150px] flex items-center justify-end p-6 sm:p-8 font-sans">
      {/* Left-half photo with smooth fade into the solid card surface */}
      <div
        className="absolute inset-y-0 left-0 w-full sm:w-[62%] bg-cover bg-left bg-no-repeat"
        style={{ backgroundImage: `url('/images/miner-safety-banner.jpg')` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, transparent 28%, rgb(var(--n-900) / 0.82) 52%, rgb(var(--n-900)) 66%)',
        }}
        aria-hidden="true"
      />

      {/* Crisp high-contrast slogan on the solid right half */}
      <div className="relative z-10 text-right space-y-1">
        <div className="text-xl sm:text-2xl font-bold leading-tight" style={{ color: 'rgb(var(--n-100))' }}>
          People Safe
        </div>
        <div className="text-sm sm:text-base font-semibold" style={{ color: 'rgb(var(--n-400))' }}>
          Mines Sustainable
        </div>
        <div className="text-sm sm:text-base font-bold" style={{ color: 'rgb(var(--cu-500))' }}>
          India Stronger
        </div>
      </div>
    </div>
  );
}
