import React, { useLayoutEffect, useRef, useState } from 'react';

/**
 * Shared Construct AI–style gliding pill tabs (GPU-only transform + spring easing).
 */
export default function LiquidTabs({ items = [], value, onChange, ariaLabel = 'Switch view', className = '', fullWidth = false, size = 'sm' }) {
  const wrapRef = useRef(null);
  const btnRefs = useRef({});
  const [pill, setPill] = useState({ x: 0, w: 0, ready: false });

  useLayoutEffect(() => {
    const update = () => {
      const wrap = wrapRef.current;
      const btn = btnRefs.current[value];
      if (!wrap || !btn) return;
      const wr = wrap.getBoundingClientRect();
      const br = btn.getBoundingClientRect();
      if (br.width === 0) return;
      setPill({
        x: br.left - wr.left + wrap.scrollLeft,
        w: br.width,
        ready: true,
      });
    };
    update();
    const raf = requestAnimationFrame(update);
    const settle = setTimeout(update, 260);
    const ro = typeof ResizeObserver !== 'undefined' && wrapRef.current ? new ResizeObserver(update) : null;
    if (ro && wrapRef.current) ro.observe(wrapRef.current);
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(settle);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [value, items.length]);

  const hClass = size === 'xs' ? '!h-7' : '!h-8';

  return (
    <div
      ref={wrapRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`tm-tabs !p-0.5 ${fullWidth ? 'flex w-full' : 'inline-flex'} ${className}`}
    >
      {pill.ready && (
        <span
          aria-hidden="true"
          className="tm-tab-pill !top-0.5 !bottom-0.5"
          style={{ width: `${pill.w}px`, transform: `translateX(${pill.x}px)` }}
        />
      )}
      {items.map((item) => {
        const active = item.id === value;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            ref={(el) => {
              btnRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            className={`tm-tab-btn ${hClass} ${fullWidth ? 'flex-1 justify-center' : ''} ${active ? 'is-active' : ''}`}
            onClick={() => onChange(item.id)}
          >
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
