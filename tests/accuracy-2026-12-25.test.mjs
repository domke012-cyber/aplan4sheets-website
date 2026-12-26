// Facts checked against connector origin/main b3cfb2a98 on 2026-12-25 (Apps Script and Marketplace 569):
// docs/writeback-models-all-v1.md (every model, Workspace Administrators only, since 2026-12-14),
// docs/writeback-in-report-v1.md (input in the report, review, read-back, 500 x 100 x 2,000 limits),
// docs/dashboard-executive-publication-v1.md and release/history/dashboard-finance-publication-v1.json (567, 568),
// docs/dashboard-presentation-production-v1.md (read-only links gated by workbook access),
// docs/analyst-refreshable-export-v469-20260928.md (Export to Sheet saves a refreshable pivot).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const raw = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const read = f => raw(f).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const PAGES = ['index.html', 'about.html', 'security.html', 'privacy.html', 'terms.html', 'guide.html', 'blog/anaplan-google-sheets-vs-excel.html'];

test('write-back is described as early access for Workspace Administrators, not as approved models', () => {
  for (const f of PAGES) {
    const t = read(f);
    assert.doesNotMatch(t, /approved models|models approved for write-back|limited preview/i, f);
    if (/write-back/i.test(t) && f !== 'privacy.html') assert.match(t, /Workspace Administrators/, f);
  }
  for (const f of ['index.html', 'about.html', 'security.html', 'guide.html']) {
    const t = read(f);
    assert.match(t, /early access/i, f);
    assert.match(t, /read back from Anaplan/, f);
  }
});

test('write-back limits are stated where the feature is explained', () => {
  const home = read('index.html'), guide = read('guide.html');
  assert.match(home, /module pivot reports of up to 2,000 cells/);
  assert.match(home, /Formatted UX, combined, grouped and linked-filter reports do not take input yet/);
  assert.match(guide, /up to 500 rows, 100 columns and 2,000 cells/);
  assert.match(guide, /will not refresh until you send or discard them/);
});

test('no page says an AI feature writes to Anaplan, and the Claude handoff is not advertised', () => {
  assert.match(read('index.html'), /never sends values to it/);
  assert.match(read('security.html'), /No AI feature can send values to Anaplan/);
  for (const f of ['index.html', 'about.html', 'guide.html', 'demos.html', 'demo.html', 'demo/llm-agent.html', 'blog/anaplan-google-sheets-vs-excel.html']) assert.doesNotMatch(read(f), /Claude/, f);
});

test('dashboards are described by what shipped: reconciled comparisons, source drill, workbook-gated sharing', () => {
  const home = read('index.html'), sec = read('security.html');
  assert.match(home, /reconciled to Anaplan totals before the dashboard is saved/);
  assert.match(home, /Expense, headcount and revenue comparisons between two versions/);
  assert.match(home, /people who can already open the workbook/);
  assert.match(sec, /changes no Google Drive permissions/);
  assert.match(sec, /viewers see the saved figures without needing their own Anaplan login/);
  for (const f of PAGES) assert.doesNotMatch(read(f), /gross margin/i, `${f}: gross margin dashboards are not released`);
});

test('the AI Analyst makes no accuracy claim and says its export is refreshable only for most answers', () => {
  const home = read('index.html'), guide = read('guide.html');
  assert.match(home, /saves most data answers as a pivot you can refresh, repivot and link/);
  assert.match(guide, /AI answers can be wrong/);
  for (const f of PAGES) assert.doesNotMatch(read(f), /\b\d{2,3}% accura|always accurate|guaranteed accura/i, f);
});

test('the new home page images are labelled as illustrations and exist', () => {
  const html = raw('index.html');
  for (const name of ['13-dashboard-bridge-preview.svg', '14-writeback-review-preview.svg']) {
    assert.ok(fs.existsSync(new URL(`../assets/product/${name}`, import.meta.url)), name);
    const img = html.match(new RegExp(`<img[^>]+${name}[^>]*>`))[0];
    assert.match(img, /alt="Illustration of/);
    assert.match(img, /width="1280" height="800"/);
  }
  assert.match(read('index.html'), /Dashboard and write-back images are illustrations/);
});
