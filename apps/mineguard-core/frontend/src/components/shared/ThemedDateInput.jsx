import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const toIso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/**
 * Custom themed calendar popover matching TerraMesh's copper/neutral palette (no native blue OS picker).
 */
export default function ThemedDateInput({ value, onChange, ariaLabel = 'Select date', className = '' }) {
  const initial = value ? new Date(`${value}T00:00:00`) : new Date();
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - 272));
      const openUp = window.innerHeight - rect.bottom < 300 && rect.top > 300;
      setPos({
        position: 'fixed',
        left: `${left}px`,
        top: openUp ? 'auto' : `${rect.bottom + 6}px`,
        bottom: openUp ? `${window.innerHeight - rect.top + 6}px` : 'auto',
        zIndex: 10050,
      });
    }
    const onDoc = (e) => {
      if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const arr = [];
    for (let i = 0; i < firstDay; i++) arr.push(null);
    for (let d = 1; d <= daysInMonth; d++) arr.push(d);
    return arr;
  }, [viewYear, viewMonth]);

  const stepMonth = (delta) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  const todayIso = toIso(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());

  return (
    <div className={`inline-block ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        onClick={() => setOpen((p) => !p)}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
        style={{
          background: 'rgb(var(--n-900))',
          border: `1px solid ${open ? 'rgb(var(--cu-500))' : 'rgb(var(--n-700))'}`,
          color: 'rgb(var(--n-100))',
        }}
      >
        <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: 'rgb(var(--cu-500))' }} />
        <span className="tabular-nums">{value || todayIso}</span>
      </button>

      {open && pos && createPortal(
        <div ref={menuRef} className="tm-date-pop" style={pos}>
          <div className="flex items-center justify-between mb-2">
            <button type="button" onClick={() => stepMonth(-1)} className="tm-icon-btn !w-7 !h-7" aria-label="Previous month">
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-bold" style={{ color: 'rgb(var(--n-100))' }}>
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button type="button" onClick={() => stepMonth(1)} className="tm-icon-btn !w-7 !h-7" aria-label="Next month">
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-[11px] font-bold mb-1" style={{ color: 'rgb(var(--n-400))' }}>
            {DAYS.map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, i) => {
              if (!d) return <div key={`e-${i}`} />;
              const iso = toIso(viewYear, viewMonth, d);
              const selected = iso === value;
              const isToday = iso === todayIso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => { onChange?.(iso); setOpen(false); }}
                  className="h-7 w-7 mx-auto rounded-full text-[11px] font-semibold cursor-pointer tabular-nums"
                  style={
                    selected
                      ? { background: 'rgb(var(--cu-500))', color: 'rgb(var(--on))' }
                      : isToday
                      ? { background: 'rgb(var(--cu-950))', color: 'rgb(var(--cu-500))', border: '1px solid rgb(var(--cu-800))' }
                      : { color: 'rgb(var(--n-200))' }
                  }
                >
                  {d}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between pt-2 mt-2 border-t" style={{ borderColor: 'rgb(var(--n-700))' }}>
            <button
              type="button"
              onClick={() => { onChange?.(todayIso); setOpen(false); }}
              className="text-[11px] font-bold cursor-pointer"
              style={{ color: 'rgb(var(--cu-500))' }}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] font-semibold cursor-pointer"
              style={{ color: 'rgb(var(--n-400))' }}
            >
              Close
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
