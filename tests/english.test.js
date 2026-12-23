import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

test('英文单文件版无外部依赖、无中文残留且脚本语法有效', async () => {
  const html = await readFile(new URL('../index-en.html', import.meta.url), 'utf8');
  assert.match(html, /<html lang="en">/);
  assert.doesNotMatch(html, /[㐀-鿿　-〿＀-￯]/);
  assert.doesNotMatch(html, /<script[^>]+src=/i);
  assert.doesNotMatch(html, /<link[^>]+rel="stylesheet"/i);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  assert.equal(scripts.length, 1);
  assert.doesNotThrow(() => new vm.Script(scripts[0][1]));
});

test('英文版构建没有改写保留的中文版', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<html lang="zh-CN">/);
  assert.match(html, /先进人工智能条件下资本主义/);
  assert.match(html, /单文件离线版/);
});

test('双语 README 使用 GitHub 兼容的数学语法且公式块闭合', async () => {
  for (const name of ['README.md', 'README.zh-CN.md']) {
    const markdown = await readFile(new URL(`../${name}`, import.meta.url), 'utf8');
    assert.doesNotMatch(markdown, /\\\(|\\\)/);
    assert.doesNotMatch(markdown, /\\operatorname(?![A-Za-z])/, `${name} 含有 GitHub 不允许的 operatorname 宏`);
    assert.doesNotMatch(markdown, /a_t\^\{?\*/, `${name} 含有会被 GitHub 改写的 a_t 星号上标`);
    assert.doesNotMatch(markdown, /\\left\\\{|\\right\\\}/, `${name} 含有会被转义破坏的定界花括号`);
    assert.doesNotMatch(markdown, /^```math$/gm);
    assert.doesNotMatch(markdown, /[　-〿＀-￯]\$(?!`)/, `${name} 中文标点后应使用 $\`…\`$ 行内数学语法`);

    let displayMath = false;
    let fencedCode = false;
    let displayBlocks = 0;
    for (const [index, line] of markdown.split('\n').entries()) {
      if (line.startsWith('```')) {
        assert.equal(displayMath, false, `${name}:${index + 1} 数学块未闭合`);
        fencedCode = !fencedCode;
        continue;
      }
      if (fencedCode) continue;
      if (line === '$$') {
        displayMath = !displayMath;
        if (displayMath) displayBlocks += 1;
        continue;
      }
      if (displayMath) continue;
      const dollarCount = line.replace(/\\\$/g, '').split('$').length - 1;
      assert.equal(dollarCount % 2, 0, `${name}:${index + 1} 行内数学定界符未闭合`);
    }
    assert.equal(displayMath, false, `${name} 存在未闭合的数学块`);
    assert.equal(fencedCode, false, `${name} 存在未闭合的代码块`);
    assert.equal(displayBlocks, 29, `${name} 数学块数量异常`);
  }
});
