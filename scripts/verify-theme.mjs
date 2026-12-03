import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { getPreferredTheme, applyTheme } from '../src/services/themeService.js';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const boot = html.match(/<script>([\s\S]*?)<\/script>/)[1];
let count = 0;
for (const { saved, system, blocked, expected } of [
  { saved: 'dark', system: false, expected: 'dark' },
  { saved: 'light', system: true, expected: 'light' },
  { saved: null, system: true, expected: 'light' },
  { saved: null, system: false, expected: 'light' },
  { saved: 'invalid', system: true, expected: 'light' },
  { blocked: true, system: true, expected: 'light' }
]) {
  const activeClasses = new Set();
  const root = { dataset: {}, style: {}, classList: { toggle: (key, enabled) => enabled ? activeClasses.add(key) : activeClasses.delete(key) } };
  const meta = { content: '', setAttribute: (key, value) => { meta[key] = value; } };
  const storage = { getItem: () => { if (blocked) throw Error('Storage denied'); return saved; }, setItem: () => { if (blocked) throw Error('Storage denied'); } };
  const document = { documentElement: root, querySelector: () => meta };
  const window = { matchMedia: () => ({ matches: system }) };
  vm.runInNewContext(boot, { document, localStorage: storage, window });
  assert.equal(root.dataset.theme, expected, 'First paint follows the saved choice or light default');
  globalThis.window = window; globalThis.localStorage = storage; globalThis.document = document;
  assert.equal(getPreferredTheme(), expected, 'React and first paint agree');
  applyTheme('dark');
  assert.ok(activeClasses.has('dark'));
  assert.equal(meta.content, '#1f1730');
  applyTheme('light');
  assert.ok(!activeClasses.has('dark'));
  assert.equal(root.dataset.theme, 'light');
  assert.equal(root.style.colorScheme, 'light');
  assert.equal(meta.content, '#fff5f3');
  count++;
}
console.log(`PASS: ${count} theme preference cases, first-paint consistency and toggling with blocked storage.`);
