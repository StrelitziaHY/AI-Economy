import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, PRESETS, makeParams, DT } from '../src/parameters.js';
import {
  bottleneckGrowth,
  groupedGini,
  initialize,
  laborDemandRatio,
  simulate,
  staticUtilization,
  uncertainty,
} from '../src/model.js';

const close = (actual, expected, tolerance = 1e-8) => {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`);
};

test('复现调研文档的三个静态演算', () => {
  close(laborDemandRatio(0.04, 0.08, 20), Math.exp(-0.8));
  close(staticUtilization(0.4, 0.30), 0.75);
  assert.equal(bottleneckGrowth(0.12, 0.05, 0.07), 0.05);
});

test('中性初始状态满足国民账户和收入分配', () => {
  const { record } = initialize(DEFAULTS);
  close(record.Y, 1);
  close(record.C, 0.60);
  close(record.I, 0.22);
  close(record.G, 0.18);
  close(record.laborShare, 0.55);
  close(record.unemployment, 0.05);
  close(record.u, 0.78);
  close(record.accountingResidual, 0);
  close(record.incomeResidual, 0);
  close(record.savingResidual, 0);
});

test('30年模拟保持存量流量和利润率恒等式', () => {
  const { history, stable } = simulate(DEFAULTS, 30);
  assert.equal(stable, true);
  assert.equal(history.length, 121);
  for (let i = 0; i < history.length; i += 1) {
    const row = history[i];
    close(row.Y, row.C + row.I + row.G);
    close(row.Y, row.wageExpertTotal + row.wageGeneralTotal + row.property);
    close(row.privateSaving, row.I + row.deficit);
    close(row.grossReturn, row.productiveProfit / row.K);
    assert.ok(row.Y >= 0 && row.Q >= 0 && row.K > 0);
    assert.ok(row.unemployment >= 0 && row.unemployment <= 0.98);
    if (i > 0) {
      const prev = history[i - 1];
      close(row.K, prev.K + (prev.I - prev.depreciation - prev.creativeDestructionAmount) * DT);
      close(row.B, prev.B + prev.deficit * DT);
    }
  }
});

test('工时制度把部分劳动节约转化为闲暇', () => {
  const weak = simulate(makeParams('accelerated', { laborStruggle: 0.05 }), 20).history.at(-1);
  const strong = simulate(makeParams('accelerated', { laborStruggle: 0.95, worktimeResponse: 1.2 }), 20).history.at(-1);
  assert.ok(strong.hoursGeneral < weak.hoursGeneral);
  assert.ok(strong.annualWageGeneral > 0);
});

test('社会所有权将财产份额转向一般家庭且总额守恒', () => {
  const { history } = simulate(makeParams('social'), 10);
  const first = history[0];
  const last = history.at(-1);
  assert.ok(last.ownership.O > first.ownership.O);
  assert.ok(last.ownership.K < first.ownership.K);
  close(last.ownership.K + last.ownership.S + last.ownership.O, 1);
});

test('物理约束在加速情景下成为可见瓶颈', () => {
  const { history } = simulate(makeParams('scarcity'), 30);
  assert.ok(history.some((row) => row.bottleneck === 'energy' || row.bottleneck === 'resource'));
  assert.ok(history.every((row) => row.energyUse <= row.energySupply + 1e-8));
  assert.ok(history.every((row) => row.resourceUse <= row.resourceSupply + 1e-8));
});

test('组间基尼对完全平等返回零', () => {
  close(groupedGini([0.5, 0.5], [1, 1]), 0);
});

test('不确定性分析可复现并给出有序分位数', () => {
  const a = uncertainty(DEFAULTS, 2, 8, 42);
  const b = uncertainty(DEFAULTS, 2, 8, 42);
  assert.deepEqual(a, b);
  for (const row of a.Y) {
    assert.ok(row.p10 <= row.median && row.median <= row.p90);
  }
});

test('六种预设均能完成50年有限模拟并保持核算闭合', () => {
  for (const preset of PRESETS) {
    const { history, stable } = simulate(makeParams(preset.id), 50);
    assert.equal(stable, true, preset.name);
    assert.equal(history.length, 201, preset.name);
    for (const row of history) {
      close(row.accountingResidual, 0, 1e-8);
      close(row.incomeResidual, 0, 1e-8);
      close(row.savingResidual, 0, 1e-8);
      assert.ok(row.Y >= 0 && Number.isFinite(row.B), preset.name);
    }
  }
});

test('不相容的人口或财产份额会被明确拒绝', () => {
  assert.throws(() => initialize({ ...DEFAULTS, ownerPopulation: 0.9, expertPopulation: 0.2 }), /人口份额/);
  assert.throws(() => initialize({ ...DEFAULTS, ownerPropertyShare: 0.95 }), /财产份额/);
});
