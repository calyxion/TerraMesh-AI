import React from 'react';
import { Download, Printer } from 'lucide-react';
import { exportCsvReport, exportDocReport, exportPdfReport } from '../../utils/reportExport';

/**
 * Reusable Construct AI–style Export CSV / DOC / PDF button group.
 */
export default function ExportButtons({ title, filenameBase, subtitle, getRows, onExport }) {
  const dateStr = new Date().toISOString().slice(0, 10);

  const run = (fmt) => {
    const rows = getRows ? getRows() : [];
    const base = `${filenameBase}_${dateStr}`;
    if (fmt === 'csv') exportCsvReport(rows, `${base}.csv`);
    else if (fmt === 'doc') exportDocReport(title, rows, `${base}.doc`, subtitle);
    else exportPdfReport(title, rows, subtitle);
    onExport?.(fmt);
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => run('csv')}
        className="px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        style={{ background: 'rgb(var(--gr-950))', color: 'rgb(var(--gr-500))', border: '1px solid rgb(var(--gr-800))' }}
      >
        <Download className="w-3.5 h-3.5" />
        <span>Export CSV</span>
      </button>
      <button
        type="button"
        onClick={() => run('doc')}
        className="px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer bg-[rgb(var(--n-900))] border border-slate-700 text-slate-200"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Export DOC</span>
      </button>
      <button
        type="button"
        onClick={() => run('pdf')}
        className="px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        style={{ background: 'rgb(var(--cu-500))', color: 'rgb(var(--on))' }}
      >
        <Printer className="w-3.5 h-3.5" />
        <span>Export PDF</span>
      </button>
    </div>
  );
}
