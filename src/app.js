import { DEFAULTS, GROUPS, PARAMETER_DEFS, PRESETS, makeParams } from './parameters.js';
import { BOTTLENECKS, simulate, uncertainty } from './model.js';
import {
  downloadSvg, formatNumber, formatPercent, renderBandChart,
  renderBottleneckRibbon, renderLineChart, renderPhaseChart,
} from './charts.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const colors = { accent: '#11685f', teal: '#68a69c', amber: '#d8933d', blue: '#3b82a0', purple: '#8b6bb1', red: '#c55d4b', green: '#527c59', gray: '#8795a1' };
const state = {
  params: { ...DEFAULTS }, preset: 'neutral', horizon: 30,
  result: null, baseline: null, cursor: -1, compare: false,
  playing: false, timer: null, uncertainty: null,
};
let simulationTimer;
let toastTimer;

function displayParameter(def, value) {
  return def.format === 'percent' ? formatPercent(value, Math.abs(value) < 0.01 ? 2 : 1) : formatNumber(value, def.step < 0.01 ? 3 : 2);
}

function buildParameters() {
  $('#parameter-groups').innerHTML = GROUPS.map((group) => {
    const definitions = PARAMETER_DEFS.filter((def) => def.group === group.id);
    return `<details class="parameter-group" ${group.id === 'ai' ? 'open' : ''}>
      <summary><span class="group-label">${escapeHtml(group.label)}${group.advanced ? '<span class="advanced-tag">高级</span>' : ''}</span></summary>
      <p class="group-description">${escapeHtml(group.description)}</p>
      ${definitions.map((def) => `<div class="parameter">
        <div class="parameter-label"><label for="range-${def.id}">${escapeHtml(def.label)}</label>${def.tip ? `<span class="info" title="${escapeHtml(def.tip)}" tabindex="0" aria-label="${escapeHtml(def.tip)}"><svg><use href="#i-info"/></svg></span>` : ''}</div>
        <div class="parameter-value-row">
          <input id="range-${def.id}" data-param="${def.id}" type="range" min="${def.min}" max="${def.max}" step="${def.step}" value="${def.value}" aria-label="${escapeHtml(def.label)}">
          <input class="parameter-number" data-number="${def.id}" type="number" min="${def.min}" max="${def.max}" step="${def.step}" value="${def.value}" aria-label="${escapeHtml(def.label)}数值">
          ${def.format === 'percent' ? '<span class="parameter-number-unit">倍率</span>' : ''}
        </div>
        ${def.evidence ? `<span class="evidence-tag">${escapeHtml(def.evidence)}</span>` : ''}
      </div>`).join('')}
    </details>`;
  }).join('');

  $$('[data-param]').forEach((input) => {
    input.addEventListener('input', () => {
      const id = input.dataset.param;
      state.params[id] = Number(input.value);
      syncParameter(id);
      scheduleSimulation();
    });
  });
  $$('[data-number]').forEach((input) => {
    input.addEventListener('input', () => {
      if (input.value === '') return;
      const id = input.dataset.number;
      const def = PARAMETER_DEFS.find((item) => item.id === id);
      const value = Math.min(def.max, Math.max(def.min, Number(input.value)));
      state.params[id] = Number.isFinite(value) ? value : def.value;
      syncParameter(id);
      scheduleSimulation();
    });
  });
  syncParameters();
}

function syncParameter(id) {
  const def = PARAMETER_DEFS.find((item) => item.id === id);
  const value = state.params[id];
  const range = $(`[data-param="${id}"]`);
  const number = $(`[data-number="${id}"]`);
  if (range) {
    range.value = value;
    range.style.setProperty('--fill', `${(value - def.min) / (def.max - def.min) * 100}%`);
    range.setAttribute('aria-valuetext', displayParameter(def, value));
  }
  if (number && document.activeElement !== number) number.value = Number(value.toFixed(5));
}

function syncParameters() {
  PARAMETER_DEFS.forEach((def) => syncParameter(def.id));
}

function buildScenarios() {
  $('#scenario-list').innerHTML = PRESETS.map((preset) => `<button class="scenario-button ${preset.id === state.preset ? 'active' : ''}" data-scenario="${preset.id}" aria-pressed="${preset.id === state.preset}"><b>${escapeHtml(preset.name)}</b><span>${escapeHtml(preset.description)}</span></button>`).join('');
  $$('[data-scenario]').forEach((button) => button.addEventListener('click', () => {
    pause();
    state.preset = button.dataset.scenario;
    state.params = makeParams(state.preset);
    state.cursor = -1;
    syncParameters();
    buildScenarios();
    runSimulation();
    toast(`已载入“${PRESETS.find((p) => p.id === state.preset).name}”情景`);
  }));
}

function scheduleSimulation() {
  pause();
  state.cursor = -1;
  clearTimeout(simulationTimer);
  simulationTimer = setTimeout(runSimulation, 60);
}

function runSimulation() {
  state.result = simulate(state.params, state.horizon);
  state.baseline = simulate(DEFAULTS, state.horizon);
  state.cursor = state.cursor < 0 ? state.result.history.length - 1 : Math.min(state.cursor, state.result.history.length - 1);
  state.uncertainty = null;
  $('#chart-uncertainty').hidden = true;
  $('#uncertainty-empty').hidden = false;
  renderAll();
}

function currentRows() {
  return {
    row: state.result.history[state.cursor],
    base: state.baseline?.history[Math.min(state.cursor, state.baseline.history.length - 1)],
  };
}

function baselineSeries(accessor, name = '中性基准') {
  return { accessor, name, color: colors.gray, dash: true };
}

function lineOptions(extra = {}) {
  return {
    history: state.result.history, cursor: state.cursor, horizon: state.horizon,
    baseline: state.compare ? baselineSeries(extra.baselineAccessor || ((r) => r.Y)) : null,
    ...extra,
  };
}

function renderOverview(row) {
  renderLineChart($('#chart-output'), lineOptions({
    series: [
      { name: '实际产出 Y', color: colors.accent, accessor: (r) => r.Y, width: 3 },
      { name: '潜在产能 Q', color: colors.amber, accessor: (r) => r.Q, dash: true },
    ], yLabel: '基期实际产出 = 1', aria: '实际产出与潜在产能', baselineAccessor: (r) => r.Y,
  }));
  renderLineChart($('#chart-demand'), lineOptions({
    series: [
      { name: '消费 C', color: colors.blue, accessor: (r) => r.C },
      { name: '投资 I', color: colors.amber, accessor: (r) => r.I },
      { name: '政府支出 G', color: colors.purple, accessor: (r) => r.G },
      { name: '总需求 D', color: colors.accent, accessor: (r) => r.D, dash: true },
    ], yLabel: '实际值；产能受限时各项同比例配给', aria: '支出构成与总需求', baselineAccessor: (r) => r.D,
  }));
  renderLineChart($('#chart-growth'), lineOptions({
    series: [
      { name: '产出增速（平滑）', color: colors.accent, accessor: (r) => r.outputGrowth },
      { name: '劳动生产率增速（平滑）', color: colors.blue, accessor: (r) => r.productivityGrowth },
      { name: '净生产性利润率', color: colors.amber, accessor: (r) => r.netReturn },
    ], formatY: (v) => formatPercent(v, 1), yLabel: '年增速；季度变化经平滑处理', aria: '产出和劳动生产率增速', baselineAccessor: (r) => r.outputGrowth,
  }));

  $('#utilization-gauge strong').textContent = formatPercent(row.u, 0);
  $('#utilization-gauge').style.setProperty('--gauge', formatPercent(Math.min(1, row.u), 0));
  $('#system-year').textContent = `第${row.t.toFixed(1)}年`;
  $('#system-status').textContent = row.u > 0.985 ? `产能约束 · ${BOTTLENECKS[row.bottleneck]}` : '需求约束';
  $('#system-status').classList.toggle('capacity', row.u > 0.985);
  $('#unmet-demand').textContent = formatNumber(row.unmetDemand, 3);
  $('#debt-ratio').textContent = formatPercent(row.B / Math.max(row.Y, 1e-9), 0);
  $('#profit-rate').textContent = formatPercent(row.netReturn, 1);
  $('#labor-utilization').textContent = formatPercent(row.laborUtilization, 1);
  const maxCapacity = Math.max(...Object.values(row.capacities));
  $('#bottleneck-list').innerHTML = Object.entries(BOTTLENECKS).map(([id, name]) => `<div class="bottleneck-row ${id === row.bottleneck ? 'active' : ''}"><span>${escapeHtml(name)}</span><div class="bar"><i style="width:${Math.min(100, row.capacities[id] / maxCapacity * 100)}%"></i></div><b>${formatNumber(row.capacities[id], 2)}</b></div>`).join('');
}

function renderLabor() {
  renderLineChart($('#chart-unemployment'), lineOptions({
    series: [
      { name: '总体', color: colors.accent, accessor: (r) => r.unemployment, width: 3 },
      { name: '一般劳动者', color: colors.amber, accessor: (r) => r.unemploymentGeneral },
      { name: '专家', color: colors.purple, accessor: (r) => r.unemploymentExpert },
    ], formatY: (v) => formatPercent(v, 0), yLabel: '失业人口 / 对应劳动力', aria: '总体与分组失业率', baselineAccessor: (r) => r.unemployment,
  }));
  renderLineChart($('#chart-hours'), lineOptions({
    series: [
      { name: '一般劳动者', color: colors.amber, accessor: (r) => r.hoursGeneral },
      { name: '专家', color: colors.purple, accessor: (r) => r.hoursExpert },
    ], yLabel: '基期年工时 = 1', aria: '年工时指数', baselineAccessor: (r) => r.hoursGeneral,
  }));
  renderLineChart($('#chart-wages'), lineOptions({
    series: [
      { name: '一般劳动者年工资', color: colors.amber, accessor: (r) => r.annualWageGeneral },
      { name: '专家年工资', color: colors.purple, accessor: (r) => r.annualWageExpert },
      { name: '劳动生产率', color: colors.accent, accessor: (r) => r.laborProductivity, dash: true },
    ], yLabel: '实际指数；年工资已包含工时变化', aria: '实际年工资和劳动生产率', baselineAccessor: (r) => r.annualWageGeneral,
  }));
  const row = state.result.history[state.cursor];
  const laborRows = [
    ['总体失业率', formatPercent(row.unemployment, 1), '专家与一般劳动按劳动力规模加权'],
    ['专家 / 一般劳动失业率', `${formatPercent(row.unemploymentExpert, 1)} / ${formatPercent(row.unemploymentGeneral, 1)}`, '分组就业向生产所需用工缓慢调整'],
    ['专家 / 一般劳动年工时', `${formatNumber(row.hoursExpert, 2)} / ${formatNumber(row.hoursGeneral, 2)}`, '基期 = 1；下降代表更多闲暇'],
    ['专家 / 一般劳动年工资', `${formatNumber(row.annualWageExpert, 2)} / ${formatNumber(row.annualWageGeneral, 2)}`, '小时工资乘年工时，已剔除就业人数'],
    ['生产所需 / 带薪就业劳动', `${formatNumber(row.requiredExpert + row.requiredGeneral, 3)} / ${formatNumber(row.employedExpert + row.employedGeneral, 3)}`, '二者差异表示在岗闲置或调整滞后'],
    ['在岗劳动利用率', formatPercent(row.laborUtilization, 1), '生产所需劳动 / 带薪就业劳动'],
  ];
  $('#labor-table').innerHTML = laborRows.map(([name, value, note]) => `<tr><td>${name}</td><td>${value}</td><td>${note}</td></tr>`).join('');
}

function renderDistribution(row) {
  renderLineChart($('#chart-class-income'), lineOptions({
    series: [
      { name: '控制性所有者', color: colors.red, accessor: (r) => r.perCapita.K },
      { name: '稀缺专家', color: colors.purple, accessor: (r) => r.perCapita.S },
      { name: '一般家庭', color: colors.accent, accessor: (r) => r.perCapita.O },
    ], yLabel: '人均税后及转移后实际收入', aria: '三类家庭人均可支配收入', baselineAccessor: (r) => r.perCapita.O,
  }));
  renderLineChart($('#chart-inequality'), lineOptions({
    series: [
      { name: '组间基尼系数', color: colors.red, accessor: (r) => r.gini },
      { name: '劳动收入份额', color: colors.accent, accessor: (r) => r.laborShare },
    ], formatY: (v) => formatNumber(v, 2), yLabel: '基尼仅为三组间下界', aria: '组间基尼和劳动收入份额', baselineAccessor: (r) => r.gini,
  }));
  renderLineChart($('#chart-ownership'), lineOptions({
    series: [
      { name: '控制性所有者', color: colors.red, accessor: (r) => r.ownership.K },
      { name: '稀缺专家', color: colors.purple, accessor: (r) => r.ownership.S },
      { name: '一般家庭', color: colors.accent, accessor: (r) => r.ownership.O },
    ], formatY: (v) => formatPercent(v, 0), yLabel: '财产收入索取权份额', aria: '三类家庭财产所有权', baselineAccessor: (r) => r.ownership.K,
  }));
  const cards = [
    { id: 'K', name: '控制性所有者', color: colors.red, note: '财产收入为主，含政府利息' },
    { id: 'S', name: '稀缺专家', color: colors.purple, note: '高小时工资与部分财产收入' },
    { id: 'O', name: '一般家庭', color: colors.accent, note: '工资、社会所有权与转移支付' },
  ];
  $('#class-cards').innerHTML = cards.map((card) => `<article class="class-card" style="--class-color:${card.color}"><div class="class-name"><b>${card.name}</b><span>人口 ${formatPercent(row.population[card.id], 0)}</span></div><strong>${formatNumber(row.perCapita[card.id], 2)}</strong><p>${card.note} · 总可支配收入 ${formatNumber(row.disposable[card.id], 3)}</p></article>`).join('');
}

function renderInnovation(row) {
  renderLineChart($('#chart-innovation'), lineOptions({
    series: [
      { name: '企业采用率', color: colors.blue, accessor: (r) => r.adoption },
      { name: '实际任务自动化', color: colors.amber, accessor: (r) => r.automation },
      { name: '新产业活动 n', color: colors.accent, accessor: (r) => r.n },
    ], formatY: (v) => formatNumber(v, 2), yLabel: '采用与自动化为份额；n为活动指数', aria: 'AI采用、自动化和新产业活动', baselineAccessor: (r) => r.automation,
  }));
  renderLineChart($('#chart-rents'), lineOptions({
    series: [
      { name: '生产性利润', color: colors.accent, accessor: (r) => r.productiveProfit },
      { name: '知识产权租金', color: colors.purple, accessor: (r) => r.rents.ip },
      { name: '能源租金', color: colors.red, accessor: (r) => r.rents.energy },
      { name: '资源租金', color: colors.green, accessor: (r) => r.rents.resource },
    ], yLabel: '占基期年产出比例', aria: '生产性利润和稀缺租金分解', baselineAccessor: (r) => r.rents.total,
  }));
  const checks = [
    { label: '商业化通过强度', value: formatPercent(row.commercialization, 1), text: '预期净收益超过进入成本时接近100%，并非外生假设所有创意都能投产。' },
    { label: '商业化创新毛形成', value: formatNumber(row.commercial, 4), text: '受AI、研发、专家、能源和“好点子递减”共同约束。' },
    { label: '新产业净形成速度', value: formatNumber(row.innovationNet, 4), text: '商业化形成减去成熟退出；净新增需求另受替代比例控制。' },
  ];
  $('#innovation-checks').innerHTML = checks.map((check) => `<article class="innovation-check"><span>${check.label}</span><strong>${check.value}</strong><p>${check.text}</p></article>`).join('');
}

function renderPhysical() {
  renderLineChart($('#chart-capacity'), lineOptions({
    series: [
      { name: '机器', color: colors.blue, accessor: (r) => r.capacities.machine },
      { name: '专家', color: colors.purple, accessor: (r) => r.capacities.expert },
      { name: '一般劳动', color: colors.amber, accessor: (r) => r.capacities.general },
      { name: '能源', color: colors.red, accessor: (r) => r.capacities.energy },
      { name: '资源', color: colors.green, accessor: (r) => r.capacities.resource },
    ], yLabel: '各约束单独允许的最大产出', aria: '五类产能约束', baselineAccessor: (r) => r.capacities.machine,
  }));
  renderLineChart($('#chart-energy'), lineOptions({
    series: [
      { name: '能源供给', color: colors.red, accessor: (r) => r.energySupply },
      { name: '实际能源使用', color: colors.accent, accessor: (r) => r.energyUse },
      { name: '能源强度', color: colors.gray, accessor: (r) => r.energyIntensity, dash: true },
    ], yLabel: '供给与使用为归一化能量；强度为每单位产出', aria: '能源供给、使用与强度', baselineAccessor: (r) => r.energyUse,
  }));
  renderLineChart($('#chart-resource'), lineOptions({
    series: [
      { name: '资源可用流量', color: colors.green, accessor: (r) => r.resourceSupply },
      { name: '实际资源使用', color: colors.accent, accessor: (r) => r.resourceUse },
      { name: '资源强度', color: colors.gray, accessor: (r) => r.resourceIntensity, dash: true },
    ], yLabel: '不可再生/再生资源的合计风格化流量', aria: '资源供给、使用与强度', baselineAccessor: (r) => r.resourceUse,
  }));
  renderBottleneckRibbon($('#bottleneck-ribbon'), state.result.history, state.cursor);
}

function renderAudit(row) {
  const residuals = [
    { label: '国民账户最大绝对误差', value: Math.max(...state.result.history.map((r) => Math.abs(r.accountingResidual))) },
    { label: '收入分配最大绝对误差', value: Math.max(...state.result.history.map((r) => Math.abs(r.incomeResidual))) },
    { label: '储蓄—投资最大绝对误差', value: Math.max(...state.result.history.map((r) => Math.abs(r.savingResidual))) },
  ];
  $('#audit-summary').innerHTML = residuals.map((item) => `<article class="audit-card"><span>${item.label}</span><strong>${item.value.toExponential(2)}</strong></article>`).join('') + `<article class="audit-card"><span>模拟完整性</span><strong>${state.result.stable ? '通过 · 数值有限' : '中止 · 查看预警'}</strong></article>`;
  const capitalOk = Math.abs(row.K) > 0 && Number.isFinite(row.K);
  const physicalOk = row.energyUse <= row.energySupply + 1e-8 && row.resourceUse <= row.resourceSupply + 1e-8;
  const rows = [
    ['实际产出 = 消费 + 投资 + 政府支出', `${formatNumber(row.Y, 6)} = ${formatNumber(row.C + row.I + row.G, 6)}`, row.accountingResidual],
    ['产出 = 专家工资 + 一般工资 + 财产收入', `${formatNumber(row.Y, 6)} = ${formatNumber(row.wageExpertTotal + row.wageGeneralTotal + row.property, 6)}`, row.incomeResidual],
    ['私人储蓄 = 投资 + 财政赤字', `${formatNumber(row.privateSaving, 6)} = ${formatNumber(row.I + row.deficit, 6)}`, row.savingResidual],
    ['能源与资源使用不超过供给', `${formatNumber(row.energyUse, 4)} / ${formatNumber(row.resourceUse, 4)}`, physicalOk ? 0 : 1],
    ['资本、债务及分配变量为有限值', `K = ${formatNumber(row.K, 4)}，B = ${formatNumber(row.B, 4)}`, capitalOk && Number.isFinite(row.B) ? 0 : 1],
  ];
  $('#audit-table').innerHTML = rows.map(([name, values, residual]) => `<tr><td>${name}</td><td>${values}</td><td class="${Math.abs(residual) < 1e-8 ? 'status-ok' : 'status-watch'}">${Math.abs(residual) < 1e-8 ? '一致' : formatNumber(residual, 8)}</td></tr>`).join('');
}

function renderKpis(row, base) {
  const delta = base && Math.abs(base.Y) > 1e-9 ? row.Y / base.Y - 1 : 0;
  $('#kpi-output').textContent = formatNumber(row.Y, 2);
  $('#kpi-output-foot').textContent = `较中性基准 ${delta >= 0 ? '+' : ''}${formatPercent(delta, 1)} · 基期 = 1`;
  $('#kpi-output-foot').className = `kpi-foot ${delta < -0.001 ? 'negative' : 'positive'}`;
  $('#kpi-growth').textContent = formatPercent(row.outputGrowth, 1);
  $('#kpi-growth-foot').textContent = `劳动生产率 ${formatPercent(row.productivityGrowth, 1)}`;
  $('#kpi-unemployment').textContent = formatPercent(row.unemployment, 1);
  $('#kpi-unemployment-foot').textContent = `一般 ${formatPercent(row.unemploymentGeneral, 0)} · 专家 ${formatPercent(row.unemploymentExpert, 0)}`;
  $('#kpi-labor-share').textContent = formatPercent(row.laborShare, 1);
  $('#kpi-labor-foot').textContent = `组间基尼 ${formatNumber(row.gini, 3)} · 年工时 ${formatNumber(row.hoursGeneral, 2)}`;
  $('#kpi-utilization').textContent = formatPercent(row.u, 1);
  $('#kpi-utilization-foot').textContent = `未满足需求 ${formatNumber(row.unmetDemand, 3)}`;
  $('#kpi-bottleneck').textContent = BOTTLENECKS[row.bottleneck];
  $('#kpi-bottleneck-foot').textContent = `政府债务 / GDP ${formatPercent(row.B / Math.max(row.Y, 1e-9), 0)}`;
  $('#time-readout').textContent = `第 ${row.t.toFixed(2)} 年`;
  const warnings = [];
  if (!state.result.stable) warnings.push(state.result.issue);
  if (row.u > 0.985) warnings.push(`当前由${BOTTLENECKS[row.bottleneck]}约束，存在未满足需求 ${formatNumber(row.unmetDemand, 3)}。`);
  if (row.unemployment > 0.35) warnings.push('高失业已触发转移支付自动稳定器，但也可能形成财政与需求反馈。');
  if (row.B / Math.max(row.Y, 1e-9) > 2 || row.deficit / Math.max(row.Y, 1e-9) > 0.08) warnings.push('政府债务或赤字压力较高，请检查财政反馈与实际利率假设。');
  $('#model-warning').hidden = warnings.length === 0;
  $('#model-warning span').textContent = warnings.slice(0, 2).join(' ');
}

function renderAll() {
  if (!state.result) return;
  const { row, base } = currentRows();
  $('#timeline').max = state.result.history.length - 1;
  $('#timeline').value = state.cursor;
  renderKpis(row, base);
  renderOverview(row);
  renderLabor();
  renderDistribution(row);
  renderInnovation(row);
  renderPhysical();
  renderPhaseChart($('#chart-phase'), state.result.history, state.cursor);
  renderAudit(row);
  if (state.uncertainty) renderUncertainty();
}

function renderUncertainty() {
  if (!state.uncertainty) return;
  const variable = $('#uncertainty-variable').value;
  const labels = {
    Y: ['总产出分布', '基期实际产出 = 1', (v) => formatNumber(v, 2)],
    unemployment: ['失业率分布', '失业人口 / 劳动力', (v) => formatPercent(v, 1)],
    laborShare: ['劳动收入份额分布', '工资总额 / 实际产出', (v) => formatPercent(v, 1)],
    u: ['产能利用率分布', '实际产出 / 潜在产能', (v) => formatPercent(v, 1)],
  };
  const [title, subtitle, formatY] = labels[variable];
  $('.uncertainty-head h2').textContent = title;
  $('.uncertainty-head p').textContent = `${subtitle} · 80次参数抽样，固定随机种子；区间是敏感性结果，不是统计置信区间。`;
  renderBandChart($('#chart-uncertainty'), state.uncertainty, variable, { formatY });
  $('#uncertainty-empty').hidden = true;
  $('#chart-uncertainty').hidden = false;
}

function play() {
  if (state.playing) { pause(); return; }
  if (state.cursor >= state.result.history.length - 1) state.cursor = 0;
  state.playing = true;
  $('#play use').setAttribute('href', '#i-pause');
  $('#play span').textContent = '暂停';
  const tick = () => {
    if (!state.playing) return;
    if (state.cursor >= state.result.history.length - 1) { pause(); return; }
    state.cursor += 1;
    renderAll();
    state.timer = setTimeout(tick, 450 / Number($('#speed').value));
  };
  tick();
}

function pause() {
  state.playing = false;
  clearTimeout(state.timer);
  $('#play use').setAttribute('href', '#i-play');
  $('#play span').textContent = '播放演化';
}

function download(content, filename, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportCsv() {
  const columns = ['t', 'Y', 'Q', 'D', 'C', 'I', 'G', 'u', 'bottleneck', 'K', 'B', 'unemployment', 'unemploymentExpert', 'unemploymentGeneral', 'hoursGeneral', 'hoursExpert', 'annualWageGeneral', 'annualWageExpert', 'laborShare', 'gini', 'netReturn', 'deficit', 'privateSaving', 'energyUse', 'energySupply', 'resourceUse', 'resourceSupply'];
  const extra = [
    ['ownerIncome', (r) => r.perCapita.K], ['expertIncome', (r) => r.perCapita.S], ['generalIncome', (r) => r.perCapita.O],
    ['ownerPropertyShare', (r) => r.ownership.K], ['expertPropertyShare', (r) => r.ownership.S], ['generalPropertyShare', (r) => r.ownership.O],
    ['ipRent', (r) => r.rents.ip], ['energyRent', (r) => r.rents.energy], ['resourceRent', (r) => r.rents.resource],
  ];
  const quote = (value) => `"${String(value).replaceAll('"', '""')}"`;
  const lines = [`# AI政治经济学实验室; preset=${state.preset}`, `# parameters=${JSON.stringify(state.params)}`, [...columns, ...extra.map(([name]) => name)].join(',')];
  state.result.history.forEach((row) => {
    const values = columns.map((key) => typeof row[key] === 'number' ? row[key] : quote(row[key]));
    values.push(...extra.map(([, accessor]) => accessor(row)));
    lines.push(values.join(','));
  });
  download(`\uFEFF${lines.join('\n')}`, `ai-political-economy-${state.preset}.csv`, 'text/csv;charset=utf-8');
  toast('完整模拟路径已导出为 CSV');
}

function exportJson() {
  const content = JSON.stringify({
    model: '临界 · AI政治经济学实验室', modelVersion: '1.0.0', generatedAt: new Date().toISOString(),
    units: '实际产出、收入与支出以基期年产出为1；季度计算，年度显示',
    scenario: state.preset, horizonYears: state.horizon, parameters: state.params,
    stable: state.result.stable, issue: state.result.issue, history: state.result.history,
  }, null, 2);
  download(content, `ai-political-economy-${state.preset}.json`, 'application/json;charset=utf-8');
  toast('参数与完整模拟路径已导出为 JSON');
}

function toast(message) {
  clearTimeout(toastTimer);
  $('#toast').textContent = message;
  $('#toast').classList.add('show');
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2600);
}

function setSidebar(open) {
  $('#sidebar').classList.toggle('open', open);
  $('#sidebar-overlay').classList.toggle('open', open);
}

function bindControls() {
  $('#play').addEventListener('click', play);
  $('#step').addEventListener('click', () => {
    pause();
    state.cursor = Math.min(state.result.history.length - 1, state.cursor + 1);
    renderAll();
  });
  $('#timeline').addEventListener('input', (event) => {
    pause();
    state.cursor = Number(event.target.value);
    renderAll();
  });
  $('#compare').addEventListener('change', (event) => { state.compare = event.target.checked; renderAll(); });
  $('#horizon').addEventListener('change', (event) => {
    pause(); state.horizon = Number(event.target.value); state.cursor = -1; runSimulation();
  });
  $('#export-csv').addEventListener('click', exportCsv);
  $('#export-json').addEventListener('click', exportJson);
  $('#reset-all').addEventListener('click', () => {
    pause(); state.preset = 'neutral'; state.params = { ...DEFAULTS }; state.cursor = -1;
    syncParameters(); buildScenarios(); runSimulation(); toast('已恢复全部中性预设值');
  });
  $$('.view-tabs button').forEach((button) => button.addEventListener('click', () => {
    $$('.view-tabs button').forEach((tab) => tab.setAttribute('aria-selected', String(tab === button)));
    $$('.tab-panel').forEach((panel) => { panel.hidden = panel.id !== `panel-${button.dataset.tab}`; });
  }));
  $$('[data-target]').forEach((button) => button.addEventListener('click', () => {
    downloadSvg($(`#${button.dataset.target}`), `${button.dataset.target}.svg`);
    toast('当前图表已导出为 SVG');
  }));
  $('#run-uncertainty').addEventListener('click', async () => {
    const button = $('#run-uncertainty');
    button.disabled = true;
    button.textContent = '正在运行80条路径…';
    await new Promise((resolve) => setTimeout(resolve, 30));
    try {
      state.uncertainty = uncertainty(state.params, state.horizon, 80);
      renderUncertainty();
      toast('不确定性分析完成：结果已固定种子，可复现');
    } finally {
      button.disabled = false;
      button.textContent = '运行 80 次抽样';
    }
  });
  $('#uncertainty-variable').addEventListener('change', renderUncertainty);
  const dialog = $('#model-dialog');
  $('#open-model').addEventListener('click', () => dialog.showModal());
  $('#close-model').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  $('#open-params').addEventListener('click', () => setSidebar(true));
  $('#close-params').addEventListener('click', () => setSidebar(false));
  $('#sidebar-overlay').addEventListener('click', () => setSidebar(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setSidebar(false);
    if (event.target.matches('input, select, button, textarea') || dialog.open) return;
    if (event.code === 'Space') { event.preventDefault(); play(); }
    if (event.code === 'ArrowRight') { event.preventDefault(); $('#step').click(); }
  });
}

buildParameters();
buildScenarios();
bindControls();
runSimulation();
