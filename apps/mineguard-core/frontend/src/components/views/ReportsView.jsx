import React, { useState } from 'react';
import {
  FileText, Download, ShieldCheck, Layers, Calendar, CheckCircle2, Printer
} from 'lucide-react';
import { useMineData } from '../../context/MineDataContext';
import { exportCsvReport, exportDocReport, exportPdfReport } from '../../utils/reportExport';
import CustomSelect from '../shared/CustomSelect';
import ThemedDateInput from '../shared/ThemedDateInput';

export default function ReportsView({ onOpenReportModal }) {
  const { kpis, sensors, alerts, aiRisk } = useMineData();
  const [reportType, setReportType] = useState('PROJECT_REG_112');
  const [dateRange, setDateRange] = useState('LAST_24_HOURS');
  const [reportDate, setReportDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [exportSuccess, setExportSuccess] = useState('');

  const buildRows = () =>
    (sensors || []).map((s) => ({
      Node: s.id || 'N/A',
      Zone: s.zone || 'Zone B',
      Status: s.status || 'SAFE',
      'Displacement (mm)': s.displacement ?? s.displacement_rate_mm_hr ?? '—',
      'Tilt (°)': s.tilt ?? '—',
      'Risk Score': s.ai_risk_score ?? aiRisk?.current_risk_score ?? '—',
      Battery: `${s.battery ?? 90}%`,
      Note: s.health_note || (s.isFrozen ? 'ADC Frozen (0% Wt)' : 'Nominal'),
      Updated: s.last_updated || 'Live',
    }));

  const reportTitleMap = {
    PROJECT_REG_112: 'TerraMesh AI — Project Standard 112 Strata Control Report',
    CMR_2017_GAS: 'TerraMesh AI — CMR 2017 Atmospheric & Ventilation Audit',
    SIH_INSPECTION: 'TerraMesh AI — Mining Safety Inspection Log',
  };

  const triggerExport = (format) => {
    const rows = buildRows();
    const title = reportTitleMap[reportType] || 'TerraMesh AI — Safety Audit Report';
    const subtitle = `Report Date: ${reportDate} · Period: ${dateRange.replace(/_/g, ' ')} · AI Risk: ${aiRisk?.current_risk_score ?? 0}% · ${rows.length} nodes`;
    const baseName = `TERRAMESH_${reportType}_${reportDate}`;

    if (format === 'csv') {
      exportCsvReport(rows, `${baseName}.csv`);
    } else if (format === 'doc') {
      exportDocReport(title, rows, `${baseName}.doc`, subtitle);
    } else {
      exportPdfReport(title, rows, subtitle);
    }
    setExportSuccess(format);
    setTimeout(() => setExportSuccess(''), 3000);
  };

  const onlineCount = (sensors || []).filter((s) => !['OFFLINE', 'STALE', 'FAILED'].includes(s.status)).length;
  const issueCount = (sensors || []).filter((s) => ['CRITICAL', 'DANGER', 'WARNING', 'DEGRADED', 'FAILED', 'SUSPECTED_FAILURE'].includes(s.status) || s.isFrozen).length;
  const activeAlerts = (alerts || []).filter((a) => !a.acknowledged).length;

  const reportArchives = [
    { id: 'PS112-904', title: 'Strata Control Safety Report', period: 'Past 7 Days', date: '2026-09-22 08:00 IST', standard: 'Project Standard 112' },
    { id: 'CMR-GAS-772', title: 'Atmospheric & Ventilation Log', period: 'Past 24 Hours', date: '2026-09-21 18:30 IST', standard: 'CMR 2017' },
    { id: 'SIH-INSP-012', title: 'Mining Safety Inspection Log', period: 'Past 30 Days', date: '2026-09-15 12:00 IST', standard: 'SIH-2026' },
    { id: 'PS112-903', title: 'Strata Control Safety Report', period: 'Past 7 Days', date: '2026-09-08 08:00 IST', standard: 'Project Standard 112' },
  ];

  return (
    <div className="space-y-4 w-full font-sans text-xs text-slate-100">
      
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg" style={{ background: 'rgb(var(--cu-950))', border: '1px solid rgb(var(--cu-800))', color: 'rgb(var(--cu-500))' }}>
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
              Statutory Safety &amp; Audit Reports
            </h1>
            <p className="text-[12px] text-slate-400">
              Safety Circular 04 &amp; Coal Mines Regulations (CMR 2017) Safety Reports
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ThemedDateInput value={reportDate} onChange={setReportDate} ariaLabel="Select report date" />
          <button
            type="button"
            onClick={() => triggerExport('csv')}
            className="px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            style={{ background: 'rgb(var(--gr-950))', color: 'rgb(var(--gr-500))', border: '1px solid rgb(var(--gr-800))' }}
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => triggerExport('doc')}
            className="px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer bg-[rgb(var(--n-900))] border border-slate-700 text-slate-200"
          >
            <Download className="w-3.5 h-3.5" /> Export DOC
          </button>
          <button
            type="button"
            onClick={() => triggerExport('pdf')}
            className="px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            style={{ background: 'rgb(var(--cu-500))', color: 'rgb(var(--on))' }}
          >
            <Printer className="w-3.5 h-3.5" /> Export PDF
          </button>
        </div>
      </div>

      {exportSuccess && (
        <div
          className="tm-panel-enter px-4 py-2.5 rounded-[10px] text-xs font-semibold flex items-center gap-2 border"
          style={{ background: 'rgb(var(--gr-950))', color: 'rgb(var(--gr-500))', borderColor: 'rgb(var(--gr-800))' }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {exportSuccess === 'csv'
            ? 'CSV report downloaded successfully.'
            : exportSuccess === 'doc'
            ? 'Landscape Word (.doc) report downloaded successfully.'
            : 'Landscape PDF print view opened.'}
        </div>
      )}

      {/* Filter & Generator Bar */}
      <div className="p-3.5 rounded-lg bg-[rgb(var(--n-900))] border border-slate-800 shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div>
            <label className="text-slate-400 block mb-1 font-medium text-[12px]">Compliance Standard / Template:</label>
            <CustomSelect
              fullWidth
              value={reportType}
              onChange={setReportType}
              ariaLabel="Compliance standard template"
              options={[
                { value: 'PROJECT_REG_112', label: 'Project Standard 112 Strata Control Dossier' },
                { value: 'CMR_2017_GAS', label: 'CMR 2017 Atmospheric & Ventilation Audit' },
                { value: 'SIH_INSPECTION', label: 'Mining Safety Inspection Log' },
              ]}
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1 font-medium text-[12px]">Observation Period:</label>
            <CustomSelect
              fullWidth
              value={dateRange}
              onChange={setDateRange}
              ariaLabel="Observation period"
              options={[
                { value: 'LAST_24_HOURS', label: 'Past 24 Hours (Operational Shift)' },
                { value: 'LAST_7_DAYS', label: 'Past 7 Days (Weekly Review)' },
                { value: 'LAST_30_DAYS', label: 'Past 30 Days (Monthly Statutory Filing)' },
              ]}
            />
          </div>

          <div>
            <button
              type="button"
              onClick={onOpenReportModal}
              className="w-full py-2 px-3 rounded bg-[rgb(var(--n-950))] hover:bg-[rgb(var(--n-800))] border border-slate-700 text-slate-200 font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" style={{ color: 'rgb(var(--cu-500))' }} />
              <span>Preview Full Audit Dossier</span>
            </button>
          </div>
        </div>
      </div>

      {/* Compliance Overview Summary — live synced from MineDataContext */}
      <div className="p-4 rounded-lg bg-[rgb(var(--n-900))] border border-slate-800 shadow-md space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <h2 className="font-semibold text-xs text-slate-200 uppercase tracking-wide">
              Jharia Colliery Sector 07 &bull; Statutory Compliance Summary
            </h2>
          </div>
          <span className="px-2 py-0.5 rounded text-[12px] font-bold bg-emerald-950/60 border border-emerald-800 text-emerald-400 font-mono-data">
            LIVE SYNCED
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded bg-[rgb(var(--n-950))] border border-slate-800">
            <span className="text-[12px] text-slate-400 block">Sensor Array Telemetry</span>
            <div className="text-sm font-bold text-emerald-400 font-mono-data mt-0.5">{onlineCount} / {(sensors || []).length || 48} Online</div>
            <p className="text-[12px] text-slate-400 mt-0.5">Live LoRa mesh telemetry state</p>
          </div>

          <div className="p-3 rounded bg-[rgb(var(--n-950))] border border-slate-800">
            <span className="text-[12px] text-red-400 block">Flagged Nodes / Alerts</span>
            <div className="text-sm font-bold text-red-400 font-mono-data mt-0.5">{issueCount} Flagged · {activeAlerts} Open</div>
            <p className="text-[12px] text-slate-400 mt-0.5">AI Risk: {aiRisk?.current_risk_score ?? 0}% ({aiRisk?.risk_level || 'SAFE'})</p>
          </div>

          <div className="p-3 rounded bg-[rgb(var(--n-950))] border border-slate-800">
            <span className="text-[12px] text-slate-400 block">Safety Officer Sign-Off</span>
            <div className="text-sm font-bold text-slate-200 mt-0.5">Er. Poovarasan K</div>
            <p className="text-[12px] text-slate-400 font-mono-data mt-0.5">Report Date: {reportDate}</p>
          </div>
        </div>
      </div>

      {/* Recent Generated Reports Log Table */}
      <div className="ops-table-container">
        <div className="p-3 bg-[rgb(var(--n-900))] border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-3.5 h-3.5" style={{ color: 'rgb(var(--cu-500))' }} />
            <h3 className="font-semibold text-xs text-slate-200 uppercase tracking-wide">Archived Safety Reports</h3>
          </div>
        </div>
        
        <table className="ops-table" aria-label="Archived compliance dossiers">
          <thead>
            <tr>
              <th>Report ID</th>
              <th>Template Standard</th>
              <th>Period Covered</th>
              <th>Generated Timestamp</th>
              <th className="text-right">Export</th>
            </tr>
          </thead>
          <tbody>
            {reportArchives.map((rep) => (
              <tr key={rep.id}>
                <td className="font-mono-data font-semibold" style={{ color: 'rgb(var(--cu-500))' }}>{rep.id}</td>
                <td className="font-medium text-slate-200">{rep.title}</td>
                <td className="text-slate-300">{rep.period}</td>
                <td className="text-slate-400 font-mono-data">{rep.date}</td>
                <td className="text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => triggerExport('csv')}
                      className="px-2 py-1 rounded bg-[rgb(var(--n-950))] border border-slate-700 text-slate-200 font-semibold cursor-pointer text-[11px]"
                    >
                      CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerExport('doc')}
                      className="px-2 py-1 rounded bg-[rgb(var(--n-950))] border border-slate-700 text-slate-200 font-semibold cursor-pointer text-[11px]"
                    >
                      DOC
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerExport('pdf')}
                      className="px-2 py-1 rounded font-semibold cursor-pointer text-[11px]"
                      style={{ background: 'rgb(var(--cu-950))', color: 'rgb(var(--cu-500))', border: '1px solid rgb(var(--cu-800))' }}
                    >
                      PDF
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}
