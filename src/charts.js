const NS = 'http://www.w3.org/2000/svg';
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

export function formatNumber(value, digits = 2) {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs >= 1000) return value.toLocaleString('zh-CN', { maximumFractionDigits: 0 });
  if (abs > 0 && abs < 0.01) return value.toExponential(1);
  return value.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function formatPercent(value, digits = 1) {
  return Number.isFinite(value) ? `${(value * 100).toFixed(digits)}%` : '—';
}

function niceDomain(values) {
  const finite = values.filter(Number.isFinite);
  if (!finite.length) return [0, 1];
  let min = Math.min(...finite);
  let max = Math.max(...finite);
  if (Math.abs(max - min) < 1e-9) {
    const pad = Math.max(0.05, Math.abs(max) * 0.1);
    return [min - pad, max + pad];
  }
  const pad = (max - min) * 0.12;
  if (min >= 0 && min - pad < 0) min = 0;
  else min -= pad;
  max += pad;
  return [min, max];
}

function ticks(min, max, count = 5) {
  return Array.from({ length: count }, (_, i) => min + (max - min) * i / (count - 1));
}

function pathFor(rows, accessor, x, y) {
  let started = false;
  return rows.map((row) => {
    const value = accessor(row);
    if (!Number.isFinite(value)) { started = false; return ''; }
    const command = started ? 'L' : 'M';
    started = true;
    return `${command}${x(row.t).toFixed(2)},${y(value).toFixed(2)}`;
  }).join(' ');
}

export function renderLineChart(element, options) {
  const {
    history, series, baseline = null, cursor = history.length - 1,
    formatY = (v) => formatNumber(v), yLabel = '', aria = '时间序列图', horizon = 30,
  } = options;
  const rows = history.slice(0, cursor + 1);
  const W = 920, H = 310, m = { top: 20, right: 24, bottom: 40, left: 66 };
  const allSeries = baseline ? [...series, baseline] : series;
  const values = allSeries.flatMap((s) => rows.map(s.accessor));
  const [yMin, yMax] = niceDomain(values);
  const xMax = Math.max(1, horizon);
  const x = (t) => m.left + t / xMax * (W - m.left - m.right);
  const y = (v) => m.top + (yMax - v) / (yMax - yMin) * (H - m.top - m.bottom);
  const grid = ticks(yMin, yMax).map((tick) => `
    <g><line x1="${m.left}" x2="${W - m.right}" y1="${y(tick)}" y2="${y(tick)}" class="chart-grid"/>
    <text x="${m.left - 10}" y="${y(tick) + 4}" text-anchor="end" class="chart-tick">${escape(formatY(tick))}</text></g>`).join('');
  const xTicks = ticks(0, xMax, 7).map((tick) => `
    <text x="${x(tick)}" y="${H - 12}" text-anchor="middle" class="chart-tick">${Math.round(tick)}年</text>`).join('');
  const lines = series.map((s) => `
    <path d="${pathFor(rows, s.accessor, x, y)}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2.5}" stroke-linecap="round" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="6 5"' : ''}/>`).join('');
  const baselinePath = baseline ? `<path d="${pathFor(rows, baseline.accessor, x, y)}" fill="none" stroke="${baseline.color || '#8795a1'}" stroke-width="1.8" stroke-dasharray="5 5" opacity=".85"/>` : '';
  const cursorLine = rows.length ? `<line x1="${x(rows.at(-1).t)}" x2="${x(rows.at(-1).t)}" y1="${m.top}" y2="${H - m.bottom}" class="chart-cursor"/>` : '';
  const legend = [...series, ...(baseline ? [baseline] : [])].map((s) => `<span class="legend-item"><i style="--legend:${s.color || '#8795a1'};${s.dash || s === baseline ? 'border-style:dashed' : ''}"></i>${escape(s.name)}</span>`).join('');

  element.innerHTML = `
    <div class="chart-legend">${legend}<span class="chart-unit">${escape(yLabel)}</span></div>
    <div class="chart-svg-wrap">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${escape(aria)}" preserveAspectRatio="xMidYMid meet">
        ${grid}${xTicks}${baselinePath}${lines}${cursorLine}
        <g class="hover-layer"></g>
        <rect x="${m.left}" y="${m.top}" width="${W - m.left - m.right}" height="${H - m.top - m.bottom}" fill="transparent" class="chart-hitbox"/>
      </svg>
      <div class="chart-tooltip" hidden></div>
    </div>`;

  const svg = element.querySelector('svg');
  const hitbox = element.querySelector('.chart-hitbox');
  const tooltip = element.querySelector('.chart-tooltip');
  const hover = element.querySelector('.hover-layer');
  hitbox.addEventListener('mousemove', (event) => {
    const rect = svg.getBoundingClientRect();
    const sx = (event.clientX - rect.left) / rect.width * W;
    const t = clamp((sx - m.left) / (W - m.left - m.right) * xMax, 0, xMax);
    const index = Math.round(t / (history.at(-1)?.t || 1) * (history.length - 1));
    const row = history[clamp(index, 0, history.length - 1)];
    if (!row) return;
    const cx = x(row.t);
    const items = [...series, ...(baseline ? [baseline] : [])];
    hover.innerHTML = `<line x1="${cx}" x2="${cx}" y1="${m.top}" y2="${H - m.bottom}" class="chart-hover-line"/>`
      + items.map((s) => {
        const value = s.accessor(row);
        return Number.isFinite(value) ? `<circle cx="${cx}" cy="${y(value)}" r="4" fill="${s.color || '#8795a1'}" stroke="white" stroke-width="2"/>` : '';
      }).join('');
    tooltip.hidden = false;
    tooltip.innerHTML = `<strong>第 ${row.t.toFixed(2)} 年</strong>${items.map((s) => `<div><i style="background:${s.color || '#8795a1'}"></i><span>${escape(s.name)}</span><b>${escape(formatY(s.accessor(row)))}</b></div>`).join('')}`;
    const wrap = element.querySelector('.chart-svg-wrap').getBoundingClientRect();
    tooltip.style.left = `${clamp(event.clientX - wrap.left + 14, 8, wrap.width - 190)}px`;
    tooltip.style.top = `${clamp(event.clientY - wrap.top - 20, 8, wrap.height - 150)}px`;
  });
  hitbox.addEventListener('mouseleave', () => {
    tooltip.hidden = true;
    hover.innerHTML = '';
  });
}

export function renderBandChart(element, data, variable, options = {}) {
  const formatY = options.formatY || ((v) => formatNumber(v));
  const rows = data[variable];
  const W = 920, H = 310, m = { top: 20, right: 24, bottom: 40, left: 66 };
  const values = rows.flatMap((row) => [row.p10, row.median, row.p90]);
  const [yMin, yMax] = niceDomain(values);
  const x = (t) => m.left + t / Math.max(1, data.t.at(-1)) * (W - m.left - m.right);
  const y = (v) => m.top + (yMax - v) / (yMax - yMin) * (H - m.top - m.bottom);
  const upper = data.t.map((t, i) => `${i ? 'L' : 'M'}${x(t)},${y(rows[i].p90)}`).join(' ');
  const reversedLower = data.t.map((_, i) => {
    const index = data.t.length - 1 - i;
    return `${i ? 'L' : 'M'}${x(data.t[index])},${y(rows[index].p10)}`;
  }).join(' ');
  const median = data.t.map((t, i) => `${i ? 'L' : 'M'}${x(t)},${y(rows[i].median)}`).join(' ');
  const grid = ticks(yMin, yMax).map((tick) => `<g><line x1="${m.left}" x2="${W - m.right}" y1="${y(tick)}" y2="${y(tick)}" class="chart-grid"/><text x="${m.left - 10}" y="${y(tick) + 4}" text-anchor="end" class="chart-tick">${escape(formatY(tick))}</text></g>`).join('');
  element.innerHTML = `
    <div class="chart-legend"><span class="legend-item"><i style="--legend:#68a69c"></i>中位数</span><span class="legend-item"><i class="legend-band"></i>10%—90%情景区间</span></div>
    <div class="chart-svg-wrap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="不确定性扇形图">
      ${grid}<path d="${upper} ${reversedLower} Z" fill="#68a69c" opacity=".17"/>
      <path d="${upper}" fill="none" stroke="#68a69c" stroke-width="1" opacity=".6"/>
      <path d="${reversedLower}" fill="none" stroke="#68a69c" stroke-width="1" opacity=".6"/>
      <path d="${median}" fill="none" stroke="#11685f" stroke-width="2.8"/>
      ${ticks(0, data.t.at(-1), 7).map((tick) => `<text x="${x(tick)}" y="${H - 12}" text-anchor="middle" class="chart-tick">${Math.round(tick)}年</text>`).join('')}
    </svg></div>`;
}

export function renderPhaseChart(element, history, cursor) {
  const rows = history.slice(0, cursor + 1);
  const W = 620, H = 340, m = { top: 24, right: 28, bottom: 52, left: 66 };
  const xValues = rows.map((r) => r.laborShare);
  const yValues = rows.map((r) => 1 - r.unemployment);
  const [xMin, xMax] = niceDomain(xValues);
  const [yMin, yMax] = niceDomain(yValues);
  const x = (v) => m.left + (v - xMin) / (xMax - xMin) * (W - m.left - m.right);
  const y = (v) => H - m.bottom - (v - yMin) / (yMax - yMin) * (H - m.top - m.bottom);
  const path = rows.map((r, i) => `${i ? 'L' : 'M'}${x(r.laborShare)},${y(1 - r.unemployment)}`).join(' ');
  const first = rows[0], last = rows.at(-1);
  element.innerHTML = `<div class="chart-svg-wrap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="就业率与劳动收入份额相图">
    ${ticks(xMin, xMax).map((v) => `<g><line x1="${x(v)}" x2="${x(v)}" y1="${m.top}" y2="${H - m.bottom}" class="chart-grid"/><text x="${x(v)}" y="${H - 26}" text-anchor="middle" class="chart-tick">${formatPercent(v, 0)}</text></g>`).join('')}
    ${ticks(yMin, yMax).map((v) => `<g><line x1="${m.left}" x2="${W - m.right}" y1="${y(v)}" y2="${y(v)}" class="chart-grid"/><text x="${m.left - 10}" y="${y(v) + 4}" text-anchor="end" class="chart-tick">${formatPercent(v, 0)}</text></g>`).join('')}
    <path d="${path}" fill="none" stroke="#11685f" stroke-width="2.5" opacity=".8"/>
    ${rows.filter((_, i) => i % 20 === 0).map((r) => `<circle cx="${x(r.laborShare)}" cy="${y(1 - r.unemployment)}" r="2.5" fill="#68a69c"/>`).join('')}
    <circle cx="${x(first.laborShare)}" cy="${y(1 - first.unemployment)}" r="6" fill="#ffffff" stroke="#546371" stroke-width="2"/>
    <circle cx="${x(last.laborShare)}" cy="${y(1 - last.unemployment)}" r="6" fill="#d8933d" stroke="#ffffff" stroke-width="2"/>
    <text x="${W / 2}" y="${H - 5}" text-anchor="middle" class="chart-axis-label">劳动收入份额</text>
    <text x="16" y="${H / 2}" text-anchor="middle" class="chart-axis-label" transform="rotate(-90 16 ${H / 2})">就业率</text>
  </svg></div><div class="phase-key"><span><i class="start-dot"></i>起点</span><span><i class="end-dot"></i>当前点</span><span>每5年一个刻度点</span></div>`;
}

export function renderBottleneckRibbon(element, history, cursor) {
  const colors = { machine: '#3b82a0', expert: '#8b6bb1', general: '#d8933d', energy: '#c55d4b', resource: '#527c59' };
  const names = { machine: '机器', expert: '专家', general: '劳动', energy: '能源', resource: '资源' };
  const rows = history.slice(0, cursor + 1);
  element.innerHTML = `<div class="bottleneck-ribbon" aria-label="瓶颈变迁">${rows.map((row) => `<i style="background:${colors[row.bottleneck]}" title="第${row.t}年：${names[row.bottleneck]}"></i>`).join('')}</div>
    <div class="ribbon-labels"><span>0年</span><span>${rows.at(-1)?.t.toFixed(0) || 0}年</span></div>`;
}

export function downloadSvg(container, filename) {
  const svg = container.querySelector('svg');
  if (!svg) return;
  const source = `<?xml version="1.0" encoding="UTF-8"?>${svg.outerHTML}`;
  const url = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
