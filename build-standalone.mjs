import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const write = (path, content) => writeFile(new URL(path, root), content, 'utf8');

let template;
try {
  template = await read('src/page.html');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  template = await read('index.html');
  await write('src/page.html', template);
}

const [css, parameters, model, charts, app] = await Promise.all([
  read('styles.css'),
  read('src/parameters.js'),
  read('src/model.js'),
  read('src/charts.js'),
  read('src/app.js'),
]);

function cleanModule(source) {
  return source
    .replace(/^import[\s\S]*?from\s+'[^']+';\r?\n/gm, '')
    .replace(/^export\s+(?=(?:const|function|let|var)\b)/gm, '');
}

function factory(source, exports, dependencies = '') {
  return `(() => {\n${dependencies}\n${cleanModule(source)}\nreturn { ${exports.join(', ')} };\n})()`;
}

const parametersModule = factory(parameters, ['DT', 'GROUPS', 'PARAMETER_DEFS', 'DEFAULTS', 'PRESETS', 'makeParams', 'validateParams']);
const modelModule = factory(model, ['BOTTLENECKS', 'laborDemandRatio', 'staticUtilization', 'bottleneckGrowth', 'groupedGini', 'initialize', 'advance', 'simulate', 'uncertainty'], 'const { DT, validateParams } = ParametersModule;');
const chartsModule = factory(charts, ['formatNumber', 'formatPercent', 'renderLineChart', 'renderBandChart', 'renderPhaseChart', 'renderBottleneckRibbon', 'downloadSvg']);

const bundle = `(() => {
'use strict';
const ParametersModule = ${parametersModule};
const ModelModule = ${modelModule};
const ChartsModule = ${chartsModule};
const { DEFAULTS, GROUPS, PARAMETER_DEFS, PRESETS, makeParams } = ParametersModule;
const { BOTTLENECKS, simulate, uncertainty } = ModelModule;
const { downloadSvg, formatNumber, formatPercent, renderBandChart, renderBottleneckRibbon, renderLineChart, renderPhaseChart } = ChartsModule;
${cleanModule(app)}
})();`.replace(/<\/script/gi, '<\\/script');

if (!template.includes('<link rel="stylesheet" href="./styles.css">') || !template.includes('<script type="module" src="./src/app.js"></script>')) {
  throw new Error('src/page.html 必须保留外部CSS和JS占位标签，构建时才能替换为内联版本。');
}

const standalone = template
  .replace('<link rel="stylesheet" href="./styles.css">', () => `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="./src/app.js"></script>', () => `<script>\n${bundle}\n</script>`)
  .replace('模型版本 1.0 · 季度步长 · 封闭实际经济', '模型版本 1.0 · 单文件离线版 · 季度步长');

await write('index.html', standalone);
console.log(`已生成单文件离线版 index.html（${Buffer.byteLength(standalone).toLocaleString('zh-CN')} 字节）`);
