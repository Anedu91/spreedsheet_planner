import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Script } from 'node:vm';

const theme = new Script(readFileSync(new URL('../web/theme.js', import.meta.url), 'utf8'));

function openPage(storage = new Map()) {
  const dataset = {};
  const select = Object.assign(new EventTarget(), { value: '' });
  const document = Object.assign(new EventTarget(), {
    documentElement: { dataset },
    querySelector: (selector) => selector === '#theme' ? select : null,
  });
  const localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  };

  theme.runInNewContext({ document, localStorage });
  const initialOverride = dataset.theme;
  document.dispatchEvent(new Event('DOMContentLoaded'));

  return {
    initialOverride,
    get override() { return dataset.theme; },
    get selection() { return select.value; },
    choose(value) {
      select.value = value;
      select.dispatchEvent(new Event('change'));
    },
  };
}

test('opens in System mode without a saved choice', () => {
  const page = openPage();
  assert.equal(page.initialOverride, undefined);
  assert.equal(page.selection, 'system');
});

test('restores each explicit choice before the controls are ready', () => {
  for (const choice of ['light', 'dark']) {
    const storage = new Map();
    openPage(storage).choose(choice);
    const reopened = openPage(storage);
    assert.equal(reopened.initialOverride, choice);
    assert.equal(reopened.selection, choice);
  }
});

test('returning to System clears the current and saved override', () => {
  const storage = new Map();
  openPage(storage).choose('dark');
  const page = openPage(storage);
  page.choose('system');
  assert.equal(page.override, undefined);

  const reopened = openPage(storage);
  assert.equal(reopened.initialOverride, undefined);
  assert.equal(reopened.selection, 'system');
});
