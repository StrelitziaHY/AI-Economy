import test from 'node:test';
import assert from 'node:assert/strict';
import { renderBandChart } from '../src/charts.js';

test('不确定性色带的正向和反向路径都从有效moveto开始', () => {
  const element = {};
  const data = {
    t: [0, 1],
    Y: [
      { p10: 0.8, median: 1, p90: 1.2 },
      { p10: 0.9, median: 1.1, p90: 1.3 },
    ],
  };
  renderBandChart(element, data, 'Y');
  const band = element.innerHTML.match(/<path d="([^"]+)" fill="#68a69c" opacity="\.17"\/>/);
  assert.ok(band);
  assert.match(band[1], /^M[\d.,]+ L[\d.,]+ M[\d.,]+ L[\d.,]+ Z$/);
});
