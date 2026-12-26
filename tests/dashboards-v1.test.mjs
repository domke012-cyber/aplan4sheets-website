import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import FakeTimers from '@sinonjs/fake-timers';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
// Text as a reader sees it: adjacent cells and blocks are separated by a space.
const squash = node => node.innerHTML.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
function fixture(query = '', reducedMotion = false) {
  const dom = new JSDOM(read('demo/dashboards.html'), {
    url: 'https://example.test/demo/dashboards.html' + query,
    runScripts: 'outside-only', pretendToBeVisual: true
  });
  const {window} = dom, errors = [], played = [];
  window.matchMedia = () => ({matches: reducedMotion});
  window.console.error = (...args) => errors.push(args.join(' '));
  const clock = FakeTimers.withGlobal(window).install();
  window.HTMLMediaElement.prototype.play = function () { played.push(this.src); return Promise.resolve(); };
  window.HTMLMediaElement.prototype.pause = function () {};
  for (const script of window.document.scripts) {
    window.eval(script.src ? fs.readFileSync(path.resolve(root, 'demo', script.getAttribute('src')), 'utf8') : script.textContent + '\nwindow.player = demoPlayer;');
  }
  const document = window.document;
  return {
    window, clock, played, errors, document, player: window.player, data: window.DashboardsData,
    stage: () => document.getElementById('dashboardsStage'),
    next: async () => { document.getElementById('nextStepBtn').click(); await clock.tickAsync(0); },
    close() { clock.uninstall(); window.close(); }
  };
}
const sum = (rows, key) => Math.round(rows.reduce((total, row) => total + row[key], 0) * 10) / 10;
const signed = value => (value < 0 ? '−' : '+') + Math.abs(value).toFixed(1);

test('Dashboard figures reconcile and agree with the home page illustration', () => {
  const f = fixture();
  try {
    const { groups, dashboard } = f.data, totals = f.window.DashboardsDemo.totals;
    assert.deepEqual({ ...totals }, { budget: 42, forecast: 48.2, change: 6.2, percent: '14.8' });
    assert.equal(sum(groups, 'budget'), 42);
    assert.equal(sum(groups, 'forecast'), 48.2);
    const changes = Array.from(groups, group => Math.round((group.forecast - group.budget) * 10) / 10);
    assert.deepEqual(changes, [3.2, 2.4, 1.6, -0.6, -0.4]);
    assert.equal(Math.round(changes.reduce((a, b) => a + b, 0) * 10) / 10, totals.change, 'Movements explain the whole change');
    const sales = groups[0];
    assert.equal(sum(sales.costCenters, 'budget'), sales.budget);
    assert.equal(sum(sales.costCenters, 'forecast'), sales.forecast);
    const svg = read('assets/product/13-dashboard-bridge-preview.svg').replace(/&amp;/g, '&');
    for (const text of [dashboard.title, dashboard.subtitle, 'Last confirmed ' + dashboard.confirmed, '$42.0M', '$48.2M', '+$6.2M', '+14.8%', ...dashboard.views, 'NORTHSTAR PLANNING']) assert.ok(svg.includes(text), 'Illustration shows ' + text);
    groups.forEach((group, index) => { assert.ok(svg.includes('>' + group.name + '<'), group.name); assert.ok(svg.includes('>' + signed(changes[index]) + '<'), group.name + ' movement'); });
    for (const center of sales.costCenters) {
      assert.ok(svg.includes('>' + center.name + '<'), center.name);
      for (const value of [center.budget.toFixed(1), center.forecast.toFixed(1), signed(Math.round((center.forecast - center.budget) * 10) / 10)]) assert.ok(svg.includes('>' + value + '<'), center.name + ' ' + value);
    }
  } finally { f.close(); }
});

test('Dashboard walkthrough goes from request to presentation one visitor-paced step at a time', async () => {
  const f = fixture();
  try {
    await f.clock.tickAsync(0);
    const { stage, data } = f;
    assert.equal(f.player.running, false);
    assert.match(squash(stage()), /Dashboards.*New dashboard.*My dashboards.*No dashboards yet.*Shared with workbook.*FY27 headcount bridge/);
    assert.ok(stage().querySelector('.sw-sidebar .sw-primary.sw-focus'));
    assert.equal(f.document.getElementById('stepRail').children.length, 9);
    f.player.play();
    for (let index = 0; index < 9; index++) {
      await f.clock.tickAsync(6000);
      assert.equal(f.player.index, index);
      assert.equal(stage().querySelectorAll('button:not(:disabled), input:not(:disabled), textarea, select, [contenteditable]').length, 0, 'Illustrations cannot collect a request or run an action');
      assert.equal(f.document.querySelector('.demo-notes').textContent, data.steps[index].caption);
      assert.equal(f.document.getElementById('lessonHeading').textContent, data.steps[index].heading);
      assert.equal(f.document.getElementById('lessonCount').textContent, `STEP 0${index + 1} OF 09`);
      const text = squash(stage());
      if (index === 1) {
        assert.equal(f.document.getElementById('dbRequest').textContent, data.request);
        assert.match(data.request, /bridge from Budget to Open Forecast/);
        assert.equal(stage().querySelector('.sw-focus').textContent, 'Create dashboard');
      }
      if (index === 2) {
        assert.equal(stage().querySelectorAll('.sw-checks .sw-checked').length, 3);
        assert.match(text, /Comparison Budget to Open Forecast.*Grouped by Functional area/);
        assert.match(text, /Reconciled to Anaplan totals: Budget \$42\.0M · Open Forecast \$48\.2M · movements \+6\.2/);
        assert.match(text, /cannot be reconciled to Anaplan stops with an explanation/);
      }
      if (index === 3 || index === 4) {
        assert.match(text, /DASHBOARD · NORTHSTAR PLANNING.*FY27 operating expense bridge.*Last confirmed Dec 16, 2026.*Refresh.*View source.*Present/);
        assert.match(text, /Budget \$42\.0M.*Open Forecast \$48\.2M.*Change \+\$6\.2M.*\+14\.8% · Unfavorable/);
        assert.deepEqual([...stage().querySelectorAll('.db-bar-row')].map(row => [row.querySelector('.db-bar-label').textContent, row.querySelector('.db-bar-value').textContent]), [
          ['Sales', '+3.2'], ['Research & Development', '+2.4'], ['General & Administrative', '+1.6'], ['Marketing', '−0.6'], ['Customer Success', '−0.4']
        ]);
        assert.deepEqual([...stage().querySelectorAll('.db-bar')].map(bar => bar.classList.contains('db-up')), [true, true, true, false, false]);
        assert.equal(Boolean(stage().querySelector('.db-drill')), index === 4, 'Cost centers appear only after drilling in');
      }
      if (index === 4) {
        assert.equal(stage().querySelector('.db-selected .db-bar-label').textContent, 'Sales');
        assert.deepEqual([...stage().querySelectorAll('.db-drill tbody tr')].map(row => [...row.cells].map(cell => cell.textContent)), [
          ['1020 Field Sales East', '5.8', '7.2', '+1.4'], ['1030 Field Sales West', '5.1', '6.2', '+1.1'],
          ['1090 Sales Operations', '2.3', '3.0', '+0.7'], ['Sales', '13.2', '16.4', '+3.2']
        ]);
        assert.match(squash(stage().querySelector('.db-drill')), /Sales · \+\$3\.2M.*All functional areas/);
      }
      if (index === 5) {
        assert.equal(stage().querySelector('.sw-sheet-tabs .sw-active').textContent, 'Opex bridge source');
        assert.equal(stage().querySelectorAll('.db-source-selected').length, 3);
        assert.match(text, /View source selected rows 2 to 4.*Sales.*1020 Field Sales East.*5\.8.*7\.2.*\+1\.4/);
        assert.equal(stage().querySelector('.db-window'), null, 'The source rows are shown in the Sheet, not in the dashboard window');
      }
      if (index === 6) {
        assert.match(text, /Last confirmed Dec 18, 2026/);
        assert.match(text, /Same scope re-read and reconciled to Anaplan totals\. No figures changed\./);
        assert.match(text, /Budget \$42\.0M.*Open Forecast \$48\.2M/);
      }
      if (index === 7) {
        assert.match(squash(stage().querySelector('.db-present')), /PRESENTING.*Full screen.*Exit.*Last confirmed Dec 18, 2026/);
        assert.deepEqual([...stage().querySelector('.db-present .db-total').cells].map(cell => cell.textContent), ['Total operating expense', '42.0', '48.2', '+6.2']);
        assert.equal(stage().querySelectorAll('.db-present tbody tr').length, 6);
      }
      if (index === 8) {
        assert.match(squash(stage().querySelector('.sw-sidebar')), /My dashboards FY27 operating expense bridge Last confirmed Dec 18, 2026 Shared with workbook FY27 headcount bridge Read-only/);
      }
      if (index < 8) {
        assert.equal(f.player.awaitingNext, true);
        await f.clock.tickAsync(30000);
        assert.equal(f.player.index, index, 'Step waits for the visitor');
        await f.next();
      }
    }
    assert.equal(f.player.finished, true);
    assert.equal(f.document.querySelector('.walkthrough-journey').hidden, false);
    assert.equal(f.document.getElementById('nextWalkthrough').getAttribute('href'), '/demo/write-back.html');
    f.player.restart();
    await f.clock.tickAsync(0);
    assert.equal(f.player.index, 0);
    assert.match(squash(stage()), /No dashboards yet/);
    assert.equal(f.document.querySelector('.walkthrough-journey').hidden, true);
    assert.deepEqual(f.errors, []);
  } finally { f.close(); }
});

test('The typed request pauses with the walkthrough and appears at once when motion is reduced', async () => {
  const f = fixture();
  try {
    await f.clock.tickAsync(0);
    f.player.play(); await f.clock.tickAsync(4000); await f.next();
    await f.clock.tickAsync(1200);
    const partial = f.document.getElementById('dbRequest').textContent;
    assert.ok(partial.length > 5 && partial.length < f.data.request.length, 'The request is typed progressively');
    assert.ok(f.data.request.startsWith(partial));
    f.player.pause(); await f.clock.tickAsync(20000);
    assert.equal(f.document.getElementById('dbRequest').textContent, partial, 'Pausing freezes the typing');
    f.player.play(); await f.clock.tickAsync(5000);
    assert.equal(f.document.getElementById('dbRequest').textContent, f.data.request);
    assert.equal(f.player.jobs.size, 0);
  } finally { f.close(); }
  const still = fixture('', true);
  try {
    await still.clock.tickAsync(0);
    still.player.play(); await still.clock.tickAsync(4000); await still.next();
    assert.equal(still.document.getElementById('dbRequest').textContent, still.data.request);
    await still.clock.tickAsync(4000); await still.next();
    assert.equal(still.stage().querySelectorAll('.sw-checks .sw-checked').length, 3);
  } finally { still.close(); }
});

test('Dashboard walkthrough is silent, says so, and makes no requests', async () => {
  const f = fixture();
  try {
    await f.clock.tickAsync(0);
    assert.equal(f.document.querySelectorAll('audio').length, 0);
    assert.equal(f.document.getElementById('muteBtn'), null);
    assert.equal(f.document.querySelector('[data-tour-replay]').hidden, true);
    assert.match(f.player.status.textContent, /^Silent walkthrough/);
    f.player.play(); await f.clock.tickAsync(1000);
    assert.match(f.player.status.textContent, /^Silent walkthrough · pauses after this step$/);
    await f.clock.tickAsync(5000);
    assert.equal(f.player.status.textContent, 'Step complete · choose Next step');
    assert.deepEqual(f.played, []);
    const page = read('demo/dashboards.html');
    assert.match(page, /Illustrative simulation · not a live model/);
    assert.match(page, /illustrative simulation, not a live model/);
    assert.match(page, /no narration/);
    assert.match(page, /all figures are fictional/);
    for (const file of ['assets/dashboards-v1.js', 'assets/dashboards-data-v1.js', 'assets/walkthrough-silent-v1.js']) {
      assert.doesNotMatch(read(file), /fetch\(|XMLHttpRequest|localStorage|sessionStorage|clipboard|speechSynthesis|sendBeacon/, file);
    }
    const copy = (page + read('assets/dashboards-data-v1.js') + read('assets/dashboards-v1.js')).replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(copy, /Claude|gross margin|\b\d{2,3}% accura|always accurate|guaranteed/i);
  } finally { f.close(); }
});

test('Embedded dashboard walkthrough plays silently and honors reduced motion', async () => {
  for (const reducedMotion of [false, true]) {
    const f = fixture('?embed=1', reducedMotion);
    try {
      await f.clock.tickAsync(45000);
      assert.deepEqual(f.played, []);
      assert.equal(f.player.muted, true);
      assert.ok(f.document.body.classList.contains('embed-mode'));
      assert.equal(f.player.finished, !reducedMotion);
      assert.equal(f.player.index, reducedMotion ? 0 : 8);
      assert.equal(f.document.querySelector('.walkthrough-journey'), null);
      assert.equal(f.document.querySelectorAll('.walkthrough-next-action').length, 0);
      assert.deepEqual(f.errors, []);
    } finally { f.close(); }
  }
});

test('The dashboard walkthrough is listed, linked and in the sitemap', () => {
  const page = file => new JSDOM(read(file)).window.document;
  const card = page('demos.html').querySelector('#analyze-plan [data-walkthrough="dashboards"]');
  assert.equal(card.getAttribute('href'), '/demo/dashboards.html');
  assert.equal(squash(card.querySelector('.demo-format')), 'Self-paced · silent');
  assert.match(squash(card), /Budget to Open Forecast bridge.*No narration/);
  const home = page('index.html');
  assert.ok(home.querySelector('#whats-new #dashboards a[href="/demo/dashboards.html"]'));
  assert.ok(home.querySelector('#whats-new #ai-analyst a[href="/demo/dashboards.html"]'));
  assert.ok(page('guide.html').querySelector('#go-further a[href="/demo/dashboards.html"]'));
  assert.match(read('sitemap.xml'), /<loc>https:\/\/aplan4sheets\.com\/demo\/dashboards\.html<\/loc>/);
  assert.match(read('demo/dashboards.html'), /<link rel="canonical" href="https:\/\/aplan4sheets\.com\/demo\/dashboards\.html">/);
});
