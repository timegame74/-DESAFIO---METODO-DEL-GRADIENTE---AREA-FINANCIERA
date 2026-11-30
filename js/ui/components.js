/* Componentes reutilizables: formato, tablas y gráficos SVG. */
(function (G) {
  'use strict';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sci = (v) => (v === null ? 'no definido' : v === 0 ? '0' : v.toExponential(3));
  const num = (v, d = 4) => {
    if (v === 0) return '0';
    const a = Math.abs(v);
    return a >= 1e7 || a < 1e-3 ? v.toExponential(3) : String(+v.toFixed(d));
  };
  const fix = (v, d = 6) => (Math.abs(v) >= 1e9 ? v.toExponential(4) : v.toFixed(d));
  const vec = (v, d = 4) => '[' + v.map((x) => fix(x, d)).join(', ') + ']';

  function table(head, rows, cls = '') {
    return `<div class="scroll"><table class="${cls}">${head ? `<thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows
      .map((r) => `<tr>${r.map((c) => (typeof c === 'string' && c.startsWith('<td') ? c : `<td>${c}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  const t = (s) => `<td class="t">${s}</td>`;
  const matrix = (M) => table(null, M.map((f, i) => f.map((v, j) => `<td class="${i === j ? 'diag' : ''}">${num(v)}</td>`)), 'matrix');

  const COLORS = ['var(--s1)', 'var(--s2)', 'var(--s3)'];
  const legend = (names) => `<div class="legend">${names.map((n, i) => `<span><i style="background:${COLORS[i]}"></i>${esc(n)}</span>`).join('')}</div>`;

  /* Gráfico de líneas. series: [{name, points:[[x,y]]}] */
  function lineChart(title, series, { logY = false, xLabel = '', hline = null, integerX = false, xStep = null } = {}) {
    const W = 520, H = 270, l = 56, r = 14, tp = 12, bt = 36;
    const f = logY ? (y) => Math.log10(Math.max(y, 1e-18)) : (y) => y;
    const xs = series.flatMap((s) => s.points.map((p) => p[0]));
    const ys = series.flatMap((s) => s.points.map((p) => f(p[1]))).concat(hline ? [f(hline)] : []);
    const x0 = Math.min(...xs), x1 = Math.max(...xs, x0 + 1);
    let y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (logY) { y0 = Math.floor(y0); y1 = Math.ceil(y1); }
    if (y1 === y0) y1 = y0 + 1;
    const X = (x) => l + ((x - x0) / (x1 - x0)) * (W - l - r);
    const Y = (v) => tp + (1 - (v - y0) / (y1 - y0)) * (H - tp - bt);
    let g = '';
    const step = logY ? Math.max(1, Math.ceil((y1 - y0) / 6)) : (y1 - y0) / 5;
    for (let v = y0; v <= y1 + 1e-9; v += step) {
      g += `<line class="grid" x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${l - 6}" y="${Y(v) + 4}" text-anchor="end">${logY ? '1e' + Math.round(v) : v.toFixed(0)}</text>`;
    }
    const nx = xStep || (integerX ? Math.max(1, Math.ceil((x1 - x0) / 10)) : (x1 - x0) / 5);
    for (let v = x0; v <= x1 + 1e-9; v += nx) g += `<text x="${X(v)}" y="${H - 20}" text-anchor="middle">${Math.round(v)}</text>`;
    g += `<text x="${(l + W - r) / 2}" y="${H - 4}" text-anchor="middle">${xLabel}</text>`;
    if (hline) g += `<line x1="${l}" x2="${W - r}" y1="${Y(f(hline))}" y2="${Y(f(hline))}" stroke="var(--bad)" stroke-dasharray="5 4"/><text x="${l + 6}" y="${Y(f(hline)) - 5}">tolerancia</text>`;
    series.forEach((s, i) => {
      g += `<polyline fill="none" stroke="${COLORS[i]}" stroke-width="2.2" points="${s.points.map((p) => `${X(p[0])},${Y(f(p[1]))}`).join(' ')}"/>`;
      g += s.points.map((p) => `<circle cx="${X(p[0])}" cy="${Y(f(p[1]))}" r="3.4" fill="${COLORS[i]}"><title>${esc(s.name)}: x = ${num(p[0])}, y = ${logY ? sci(p[1]) : num(p[1])}</title></circle>`).join('');
    });
    return `<figure><figcaption>${title}</figcaption>${legend(series.map((s) => s.name))}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">${g}</svg></figure>`;
  }

  /* Barras horizontales agrupadas. */
  function barChart(title, labels, series, fmt = num) {
    const W = 520, l = 112, r = 70, bh = 11, gap = 12, row = series.length * bh + gap;
    const H = labels.length * row + 6;
    const max = Math.max(...series.flatMap((s) => s.values.map(Math.abs)), 0) || 1;
    let g = '';
    labels.forEach((lb, i) => {
      g += `<text x="${l - 8}" y="${i * row + (series.length * bh) / 2 + 7}" text-anchor="end">${esc(lb)}</text>`;
      series.forEach((s, k) => {
        const v = s.values[i], w = (Math.abs(v) / max) * (W - l - r), y = i * row + k * bh + 3;
        g += `<rect x="${l}" y="${y}" width="${Math.max(w, 1)}" height="${bh - 1}" fill="${COLORS[k]}"><title>${esc(lb)} · ${esc(s.name)}: ${fmt(v)}</title></rect><text x="${l + w + 5}" y="${y + 9}">${fmt(v)}</text>`;
      });
    });
    return `<figure><figcaption>${title}</figcaption>${legend(series.map((s) => s.name))}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">${g}</svg></figure>`;
  }
  G.ui = { esc, sci, num, fix, vec, table, t, matrix, lineChart, barChart };
})(globalThis.GCP);
