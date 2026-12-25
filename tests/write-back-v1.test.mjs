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
  const dom = new JSDOM(read('demo/write-back.html'), {
    url: 'https://example.test/demo/write-back.html' + query,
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
  const stage = () => document.getElementById('writeBackStage');
  return {
    window, clock, played, errors, document, stage, player: window.player, data: window.WriteBackData, demo: window.WriteBackDemo,
    cell: ref => stage().querySelector(`[data-cell="${ref}"]`),
    totals: () => Array.from(stage().querySelectorAll('.wb-total td'), cell => cell.textContent),
    edited: () => Array.from(stage().querySelectorAll('.wb-edited[data-cell]'), cell => cell.dataset.cell + '=' + cell.textContent),
    next: async () => { document.getElementById('nextStepBtn').click(); await clock.tickAsync(0); },
    close() { clock.uninstall(); window.close(); }
  };
}
const LOADED_TOTALS = ['616,600', '619,800', '628,900', '630,900'];
const CONFIRMED_TOTALS = ['616,600', '619,800', '636,400', '635,500'];

test('Write-back figures reconcile and agree with the home page illustration', () => {
  const f = fixture();
  try {
    const { lineItems, periods } = f.data;
    periods.forEach((_, period) => {
      assert.equal(lineItems.reduce((total, item) => total + item.loaded[period], 0), f.demo.loadedTotals[period]);
    });
    assert.deepEqual(Array.from(f.demo.loadedTotals, value => value.toLocaleString('en-US')), LOADED_TOTALS);
    assert.deepEqual(Array.from(f.demo.confirmedTotals, value => value.toLocaleString('en-US')), CONFIRMED_TOTALS);
    assert.deepEqual(Array.from(f.demo.sent, change => [change.name, change.period, change.cell, change.loaded, change.typed]), [
      ['Travel & Entertainment', 'Mar 27', 'E9', 84000, 91500], ['Software Subscriptions', 'Apr 27', 'F10', 126400, 131000]
    ]);
    // Each confirmed total moves by exactly the difference that was sent.
    assert.equal(f.demo.confirmedTotals[2] - f.demo.loadedTotals[2], 91500 - 84000);
    assert.equal(f.demo.confirmedTotals[3] - f.demo.loadedTotals[3], 131000 - 126400);
    const svg = read('assets/product/14-writeback-review-preview.svg').replace(/&amp;/g, '&');
    for (const text of [f.data.report, f.data.user, 'Write back to Anaplan', 'Send 2 changes', 'Loaded', 'In Anaplan', 'Typed value', 'ready to send', 'kept in the Sheet', 'Mar 27 · E9', 'Apr 27 · F10', '84,000', '91,500', '126,400', '131,000', ...LOADED_TOTALS, ...periods, ...Array.from(lineItems, item => item.name), '1020 Field Sales East', 'Open Forecast']) {
      assert.ok(svg.includes(text), 'Illustration shows ' + text);
    }
  } finally { f.close(); }
});

test('Write-back walkthrough shows input, a held refresh, review, send, read-back and discard in order', async () => {
  const f = fixture();
  try {
    await f.clock.tickAsync(0);
    const { stage, data } = f;
    assert.equal(f.player.running, false);
    assert.equal(stage().querySelector('.wb-switch input').checked, false, 'Input starts switched off');
    assert.match(squash(stage()), /Writeback Off Allow input in this report/);
    f.player.play();
    for (let index = 0; index < 8; index++) {
      await f.clock.tickAsync(6000);
      assert.equal(f.player.index, index);
      assert.equal(stage().querySelectorAll('button:not(:disabled), input:not(:disabled), textarea, select, [contenteditable]').length, 0, 'Illustrations cannot collect values or send anything');
      assert.equal(f.document.querySelector('.demo-notes').textContent, data.steps[index].caption);
      assert.equal(f.document.getElementById('lessonHeading').textContent, data.steps[index].heading);
      const text = squash(stage());
      if (index === 0) {
        assert.equal(stage().querySelector('.wb-switch input').checked, true);
        assert.match(text, /Repivot · FY27 Forecast Input.*Writeback On when applied Allow input in this report.*Numbers only\. Input turns on when you choose Apply Changes/);
        assert.equal(stage().querySelector('.sw-focus').textContent, 'Apply Changes');
      }
      if (index === 1) {
        assert.equal(stage().querySelectorAll('td.wb-input').length, 12, 'Three line items by four months accept input');
        assert.equal(stage().querySelectorAll('.wb-total .wb-input').length, 0, 'Totals stay read-only');
        assert.deepEqual(f.edited(), []);
        assert.deepEqual(f.totals(), LOADED_TOTALS);
        assert.match(text, /Shaded cells accept input.*Totals and formulas are read-only/);
      }
      if (index === 2 || index === 3) {
        assert.deepEqual(f.edited(), ['E9=91,500', 'F10=131,000']);
        assert.deepEqual(f.totals(), LOADED_TOTALS, 'Totals are not recalculated before a send');
        assert.match(squash(stage().querySelector('.sw-sidebar')), /Write-back.*FY27 Forecast Input.*Input on · 2 unsent.*Review/);
      }
      if (index === 3) {
        assert.match(text, /Not refreshed: this report has 2 unsent input changes\. Send or discard them from Extensions → aPlan4Sheets → Review input sheet changes, then refresh again\./);
        assert.match(text, /Refresh finished: 0 completed, 1 not refreshed \(unsent input changes\)/);
      }
      if (index === 4) {
        const review = stage().querySelector('.wb-review');
        assert.equal(review.querySelector('h3').textContent, 'Write back to Anaplan');
        assert.deepEqual(Array.from(review.querySelectorAll('thead th'), th => th.textContent), ['Input', 'Loaded', 'In Anaplan', 'Typed value']);
        assert.deepEqual(Array.from(review.querySelectorAll('tbody tr'), row => squash(row)), [
          'Travel & Entertainment Mar 27 · E9 84,000 84,000 91,500', 'Software Subscriptions Apr 27 · F10 126,400 126,400 131,000'
        ]);
        assert.match(squash(review), /2 ready to send 0 kept in the Sheet/);
        assert.match(squash(review), /Connected as planner@northstar\.example/);
        assert.deepEqual(Array.from(review.querySelectorAll('.sw-window-actions button'), button => button.textContent), ['Go to report', 'Discard', 'Review again', 'Send 2 changes']);
        assert.equal(review.querySelector('.sw-focus').textContent, 'Send 2 changes');
      }
      if (index === 5) {
        assert.equal(stage().querySelectorAll('.sw-checks li').length, 3);
        assert.equal(stage().querySelectorAll('.sw-checks .sw-checked').length, 3, 'Confirmation follows the send and both read-backs');
        assert.match(text, /Sent 2 cells with your own Anaplan login.*Read back from Anaplan: Travel & Entertainment · Mar 27 is 91,500.*Read back from Anaplan: Software Subscriptions · Apr 27 is 131,000/);
        assert.match(text, /2 changes confirmed in Anaplan/);
        assert.match(text, /Each sent cell was read back from Anaplan/);
      }
      if (index === 6) {
        assert.deepEqual(f.edited(), []);
        assert.equal(f.cell('E9').textContent, '91,500');
        assert.equal(f.cell('F10').textContent, '131,000');
        assert.deepEqual(f.totals(), CONFIRMED_TOTALS);
        assert.match(squash(stage().querySelector('.sw-sidebar')), /no changes waiting/);
      }
      if (index === 7) {
        assert.match(text, /Discarded 1 change\. Salaries & Wages · Feb 27 is back to 412,000\. Nothing was sent to Anaplan\./);
        assert.equal(f.cell('D8').textContent, '412,000');
        assert.deepEqual(f.edited(), []);
        assert.deepEqual(f.totals(), CONFIRMED_TOTALS, 'A discard changes no totals');
      }
      if (index < 7) {
        assert.equal(f.player.awaitingNext, true);
        await f.clock.tickAsync(30000);
        assert.equal(f.player.index, index, 'Step waits for the visitor');
        await f.next();
        if (index === 4) {
          assert.equal(stage().querySelectorAll('.sw-checks .sw-checked').length, 0, 'Nothing is confirmed before the read-back');
          assert.doesNotMatch(squash(stage()), /confirmed in Anaplan/);
        }
        if (index === 6) {
          await f.clock.tickAsync(500);
          const review = stage().querySelector('.wb-review');
          assert.match(squash(review), /Salaries & Wages Feb 27 · D8 412,000 412,000 421,000/);
          assert.equal(review.querySelector('.sw-focus').textContent, 'Discard');
        }
      }
    }
    assert.equal(f.player.finished, true);
    assert.equal(f.document.querySelector('.walkthrough-journey').hidden, false);
    assert.equal(f.document.getElementById('nextWalkthrough').getAttribute('href'), '/guide.html#go-further');
    assert.equal(f.document.querySelector('.journey-alternative').getAttribute('href'), '/demo/dashboards.html');
    f.player.restart();
    await f.clock.tickAsync(0);
    assert.equal(f.player.index, 0);
    assert.equal(stage().querySelector('.wb-switch input').checked, false);
    assert.deepEqual(f.errors, []);
  } finally { f.close(); }
});

test('Typed numbers appear progressively, freeze on pause, and appear at once when motion is reduced', async () => {
  const f = fixture();
  try {
    await f.clock.tickAsync(0);
    f.player.play(); await f.clock.tickAsync(4000); await f.next();
    await f.clock.tickAsync(4000); await f.next();
    await f.clock.tickAsync(800);
    const partial = f.cell('E9').textContent;
    assert.ok(partial.length > 0 && partial.length < '91,500'.length && '91,500'.startsWith(partial), 'The first number is typed digit by digit');
    assert.equal(f.cell('F10').textContent, '126,400');
    f.player.pause(); await f.clock.tickAsync(20000);
    assert.equal(f.cell('E9').textContent, partial, 'Pausing freezes the typing');
    f.player.play(); await f.clock.tickAsync(5000);
    assert.deepEqual(f.edited(), ['E9=91,500', 'F10=131,000']);
    assert.equal(f.player.jobs.size, 0);
  } finally { f.close(); }
  const still = fixture('', true);
  try {
    await still.clock.tickAsync(0);
    assert.equal(still.stage().querySelector('.wb-switch input').checked, true, 'Reduced motion shows each step in its finished state');
    still.player.play(); await still.clock.tickAsync(4000); await still.next();
    await still.clock.tickAsync(4000); await still.next();
    assert.deepEqual(still.edited(), ['E9=91,500', 'F10=131,000']);
  } finally { still.close(); }
});

test('Write-back walkthrough states its early-access limits and is silent', async () => {
  const f = fixture();
  try {
    await f.clock.tickAsync(0);
    assert.equal(f.document.querySelectorAll('audio').length, 0);
    assert.equal(f.document.querySelector('[data-tour-replay]').hidden, true);
    assert.match(f.player.status.textContent, /^Silent walkthrough/);
    assert.deepEqual(f.played, []);
    const page = read('demo/write-back.html'), visible = page.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.match(visible, /EARLY ACCESS/);
    assert.match(visible, /Write-back is in early access\. Sending is currently limited to Anaplan Workspace Administrators\./);
    assert.match(visible, /numeric cells in module pivot reports of up to 500 rows, 100 columns and 2,000 cells/);
    assert.match(visible, /Formatted UX, combined, grouped and linked-filter reports do not take input yet/);
    assert.match(visible, /read back from Anaplan before the send is confirmed/);
    assert.equal(f.document.getElementById('writeBackLimits').textContent, f.data.limits, 'The page and the fixture state the same limits');
    assert.match(page, /Illustrative simulation · not a live model/);
    assert.match(visible, /illustrative simulation, not a live model\. Nothing is sent to Anaplan/);
    assert.match(visible, /no narration/);
    const captions = Array.from(f.data.steps, step => step.caption + ' ' + step.tip).join(' ');
    assert.match(captions, /early access/);
    assert.match(captions, /Workspace Administrators/);
    assert.match(captions, /will not refresh until you send or discard them/);
    assert.match(captions, /No AI feature can send values to Anaplan/);
    for (const file of ['assets/write-back-v1.js', 'assets/write-back-data-v1.js']) {
      assert.doesNotMatch(read(file), /fetch\(|XMLHttpRequest|localStorage|sessionStorage|clipboard|speechSynthesis|sendBeacon/, file);
    }
    const copy = visible + read('assets/write-back-data-v1.js') + read('assets/write-back-v1.js');
    assert.doesNotMatch(copy, /Claude|gross margin|approved models|limited preview|\b\d{2,3}% accura|always accurate|guaranteed/i);
  } finally { f.close(); }
});

test('Embedded write-back walkthrough plays silently and honors reduced motion', async () => {
  for (const reducedMotion of [false, true]) {
    const f = fixture('?embed=1', reducedMotion);
    try {
      await f.clock.tickAsync(45000);
      assert.deepEqual(f.played, []);
      assert.equal(f.player.muted, true);
      assert.ok(f.document.body.classList.contains('embed-mode'));
      assert.equal(f.player.finished, !reducedMotion);
      assert.equal(f.player.index, reducedMotion ? 0 : 7);
      assert.equal(f.document.querySelector('.walkthrough-journey'), null);
      assert.equal(f.document.querySelectorAll('.walkthrough-next-action').length, 0);
      assert.deepEqual(f.errors, []);
    } finally { f.close(); }
  }
});

test('The write-back walkthrough is listed as early access, linked and in the sitemap', () => {
  const page = file => new JSDOM(read(file)).window.document;
  const card = page('demos.html').querySelector('#analyze-plan [data-walkthrough="write-back"]');
  assert.equal(card.getAttribute('href'), '/demo/write-back.html');
  assert.equal(squash(card.querySelector('.demo-format')), 'Self-paced · silent');
  assert.match(squash(card.querySelector('.demo-audience')), /Anaplan Workspace Administrators · early access/);
  assert.match(squash(card), /read-back confirmation.*No narration/);
  assert.ok(page('index.html').querySelector('#whats-new #write-back a[href="/demo/write-back.html"]'));
  assert.ok(page('guide.html').querySelector('#go-further a[href="/demo/write-back.html"]'));
  assert.match(read('sitemap.xml'), /<loc>https:\/\/aplan4sheets\.com\/demo\/write-back\.html<\/loc>/);
  assert.match(read('demo/write-back.html'), /<link rel="canonical" href="https:\/\/aplan4sheets\.com\/demo\/write-back\.html">/);
});
