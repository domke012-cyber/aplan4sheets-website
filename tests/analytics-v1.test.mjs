import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const source = read('assets/analytics-v1.js');
const withId = source.replace(/const ID = '[^']*'/, "const ID = 'G-TEST123'");
const KEY = 'a4s-analytics-consent';
const pages = [...fs.readdirSync(root), ...['blog', 'demo'].flatMap(d => fs.readdirSync(path.join(root, d)).map(f => `${d}/${f}`))].filter(f => f.endsWith('.html'));

function open({ code = withId, url = 'https://aplan4sheets.com/', choice, gpc = false } = {}) {
  const dom = new JSDOM('<body><a id="m" href="https://workspace.google.com/marketplace/app/aplan4sheets/751768451107">Install</a><footer></footer></body>', { url, runScripts: 'outside-only' });
  const { window } = dom, d = window.document;
  Object.defineProperty(window.navigator, 'globalPrivacyControl', { value: gpc });
  if (choice) window.localStorage.setItem(KEY, choice);
  window.eval(code);
  // jsdom reports "loading" until its load event, so start the script the way a browser would.
  if (d.readyState === 'loading') d.dispatchEvent(new window.Event('DOMContentLoaded'));
  return {
    window, d, banner: () => d.querySelector('.a4s-consent'), tag: () => d.querySelector('script[src*="googletagmanager"]'),
    events: () => (window.dataLayer || []).map(a => [...a]).filter(a => a[0] === 'event'),
    close: () => window.close()
  };
}

test('Every page loads the analytics script once', () => {
  assert.ok(pages.length > 25);
  for (const page of pages) assert.equal((read(page).match(/src="(?:\.\.)?\/assets\/analytics-v1\.js" defer/g) || []).length, 1, page);
});

test('Nothing loads before a choice, and Accept loads the tag with advertising off', () => {
  const p = open();
  try {
    assert.ok(p.banner());
    assert.equal(p.tag(), null);
    assert.equal(p.window.dataLayer, undefined);
    p.d.querySelector('#m').click();
    assert.equal(p.window.dataLayer, undefined, 'No install click is recorded without consent');
    p.d.querySelector('[data-consent="yes"]').click();
    assert.equal(p.banner(), null);
    assert.match(p.tag().src, /id=G-TEST123$/);
    const calls = p.window.dataLayer.map(a => [...a]);
    assert.equal(calls[0][2].analytics_storage, 'granted');
    for (const key of ['ad_storage', 'ad_user_data', 'ad_personalization']) assert.equal(calls[0][2][key], 'denied');
    assert.equal(calls[2][2].allow_google_signals, false);
    p.d.querySelector('#m').click();
    assert.equal(p.events().length, 1);
    assert.equal(p.events()[0][1], 'marketplace_click');
  } finally { p.close(); }
});

test('Decline is remembered, loads nothing and can be reopened from Cookie settings', () => {
  const p = open();
  try {
    p.d.querySelector('[data-consent="no"]').click();
    assert.equal(p.window.localStorage.getItem(KEY), 'denied');
    assert.equal(p.tag(), null);
    assert.equal(p.banner(), null);
    p.d.querySelector('[data-cookie-settings]').click();
    assert.ok(p.banner());
  } finally { p.close(); }
  const again = open({ choice: 'denied' });
  try { assert.equal(again.banner(), null); assert.equal(again.tag(), null); } finally { again.close(); }
});

test('Returning visitors who accepted are not asked again; a browser privacy signal counts as a decline', () => {
  const yes = open({ choice: 'granted' });
  try { assert.equal(yes.banner(), null); assert.ok(yes.tag()); } finally { yes.close(); }
  const gpc = open({ gpc: true });
  try { assert.equal(gpc.banner(), null); assert.equal(gpc.tag(), null); } finally { gpc.close(); }
});

test('Without a measurement ID, or away from the live site, nothing happens', () => {
  for (const options of [{ code: source.replace(/const ID = '[^']*'/, "const ID = ''") }, { url: 'http://127.0.0.1:8765/' }]) {
    const p = open(options);
    try { assert.equal(p.banner(), null); assert.equal(p.tag(), null); assert.equal(p.d.querySelector('[data-cookie-settings]'), null); } finally { p.close(); }
  }
});

test('The privacy and security pages describe optional analytics', () => {
  assert.match(read('privacy.html'), /id="website-analytics"/);
  assert.match(read('security.html'), /href="\/privacy\.html#website-analytics"/);
  assert.doesNotMatch(read('security.html'), /sets no cookies|no analytics/);
});
