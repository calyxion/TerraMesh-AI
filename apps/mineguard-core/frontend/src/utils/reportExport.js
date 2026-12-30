// Shared CSV, landscape Word (.doc), and landscape PDF report exporters (Construct AI pattern, TerraMesh themed)

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeCsv(val) {
  const s = String(val ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function buildReportHtml(title, rows, subtitle = '') {
  const headers = Object.keys(
    rows[0] || { Node: '', Zone: '', Status: '', Displacement: '', Tilt: '', Risk: '', Battery: '', Updated: '' }
  );
  const thead = headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
  const tbody = rows.length
    ? rows
        .map((r) => `<tr>${headers.map((h) => `<td>${escapeHtml(r[h])}</td>`).join('')}</tr>`)
        .join('')
    : `<tr><td colspan="${headers.length}" style="text-align:center;color:#666;padding:16px;">No records to display.</td></tr>`;

  const meta = subtitle || `Generated ${new Date().toLocaleString()} · ${rows.length} record${rows.length === 1 ? '' : 's'}`;

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<!--[if gte mso 9]>
<xml>
  <w:WordDocument>
    <w:View>Print</w:View>
    <w:Zoom>100</w:Zoom>
  </w:WordDocument>
</xml>
<![endif]-->
<style>
  @page { size: A4 landscape; margin: 12mm; }
  @page Section1 { size: 297mm 210mm; mso-page-orientation: landscape; margin: 12mm; }
  div.Section1 { page: Section1; }
  body { font-family: Arial, Helvetica, sans-serif; color: #1f1e1a; margin: 0; padding: 16px; background: #fff; }
  h2 { margin: 0 0 4px 0; font-size: 18px; letter-spacing: 0.01em; }
  .meta { font-size: 11px; color: #57534a; margin: 0 0 12px 0; }
  table { border-collapse: collapse; width: 100%; table-layout: fixed; font-size: 10.5px; }
  th { background: #c2410c; color: #ffffff; font-weight: 700; text-align: left; border: 1px solid #9a3412; padding: 6px 7px; }
  td { border: 1px solid #e5e3dc; padding: 5px 7px; vertical-align: top; word-wrap: break-word; }
  tr:nth-child(even) td { background: #faf9f6; }
  @media print {
    body { padding: 0; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
<div class="Section1">
  <h2>${escapeHtml(title)}</h2>
  <p class="meta">${escapeHtml(meta)}</p>
  <table>
    <thead><tr>${thead}</tr></thead>
    <tbody>${tbody}</tbody>
  </table>
</div>
</body>
</html>`;
}

export function exportCsvReport(rows, filename) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportDocReport(title, rows, filename, subtitle = '') {
  const html = buildReportHtml(title, rows, subtitle);
  const blob = new Blob(['\uFEFF' + html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.doc') ? filename : `${filename}.doc`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportPdfReport(title, rows, subtitle = '') {
  const html = buildReportHtml(title, rows, subtitle);
  const win = window.open('', '_blank', 'width=1100,height=720');
  if (!win) {
    window.print();
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 250);
}
