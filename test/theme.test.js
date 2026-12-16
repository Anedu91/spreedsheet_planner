import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, Script } from 'node:vm';

const theme = new Script(readFileSync(new URL('../web/theme.js', import.meta.url), 'utf8'));
const bindTheme = new Script('bindTheme(select)');

function preferenceStorage() {
  const entries = new Map();
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: (key) => entries.delete(key),
  };
}

function openPage(browser = { localStorage: preferenceStorage() }) {
  const dataset = {};
  const select = Object.assign(new EventTarget(), { value: '' });
  const context = createContext({
    document: { documentElement: { dataset } },
    select,
    window: browser,
  });

  theme.runInContext(context);
  const initialOverride = dataset.theme;
  bindTheme.runInContext(context);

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
    const browser = { localStorage: preferenceStorage() };
    openPage(browser).choose(choice);
    const reopened = openPage(browser);
    assert.equal(reopened.initialOverride, choice);
    assert.equal(reopened.selection, choice);
  }
});

test('returning to System clears the current and saved override', () => {
  const browser = { localStorage: preferenceStorage() };
  openPage(browser).choose('dark');
  const page = openPage(browser);
  page.choose('system');
  assert.equal(page.override, undefined);

  const reopened = openPage(browser);
  assert.equal(reopened.initialOverride, undefined);
  assert.equal(reopened.selection, 'system');
});

test('the current page can change themes when site storage is denied', () => {
  const page = openPage({
    get localStorage() { throw new DOMException('Storage is blocked', 'SecurityError'); },
  });
  assert.equal(page.initialOverride, undefined);
  assert.equal(page.selection, 'system');
  page.choose('dark');
  assert.equal(page.override, 'dark');
  page.choose('light');
  assert.equal(page.override, 'light');
  page.choose('system');
  assert.equal(page.override, undefined);
});

test('a full storage quota does not cancel a theme change', () => {
  const page = openPage({
    localStorage: {
      getItem: () => null,
      setItem: () => { throw new DOMException('Storage is full', 'QuotaExceededError'); },
    },
  });
  page.choose('dark');
  assert.equal(page.override, 'dark');
});
