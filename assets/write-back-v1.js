/* Read-only write-back illustrations; interaction belongs to the shared player. */
(function (root) {
  'use strict';
  const data = root.WriteBackData;
  const number = value => value.toLocaleString('en-US');
  const escape = text => String(text).replace(/&/g, '&amp;');
  const cellRef = change => data.columns[change.period] + (data.firstRow + change.item);
  const describe = change => ({
    ...change,
    name: data.lineItems[change.item].name,
    period: data.periods[change.period],
    cell: cellRef(change),
    loaded: data.lineItems[change.item].loaded[change.period]
  });
  const sent = data.edits.map(describe);
  const discarded = describe(data.discarded);
  // Values in the sheet: what the last refresh loaded, with any number of typed changes on top.
  function values(changes) {
    const grid = data.lineItems.map(item => item.loaded.slice());
    for (const change of changes) grid[change.item][data.periods.indexOf(change.period)] = change.typed;
    return grid;
  }
  const totals = grid => data.periods.map((_, period) => grid.reduce((sum, row) => sum + row[period], 0));
  const loadedTotals = totals(values([]));
  const confirmedTotals = totals(values(sent));
  const button = (text, style = '', focus = false) => `<button type="button" disabled class="sw-mock-button${style ? ' sw-' + style : ''}${focus ? ' sw-focus' : ''}">${text}</button>`;
  const plural = count => count + (count === 1 ? ' change' : ' changes');

  function header() {
    return `<div class="sw-sheet-header"><span class="sw-sheets-symbol" aria-hidden="true"></span><div><strong>${data.report} · ${data.model}</strong><p>File　Edit　View　Insert　Format　Data　Tools　Extensions</p></div><span class="sw-demo-tag">ILLUSTRATION</span></div>`;
  }
  function workspace(content, side = '', modal = false) {
    return `${header()}<div class="sw-workspace${modal ? ' sw-modal' : ''}"><div class="sw-sheet-area">${content}</div>${side}</div>`;
  }
  function sidebar(unsent, focus = false) {
    const status = unsent ? `<small class="wb-unsent">Input on · ${unsent} unsent</small>` : '<small>Input on · no changes waiting</small>';
    return `<aside class="sw-sidebar" aria-label="Illustrative aPlan4Sheets sidebar"><div class="sw-sidebar-brand">aPlan4Sheets <span>EXAMPLE</span></div><div class="sw-model-label">CONNECTED MODEL</div><div class="sw-model-name">${data.model}</div><div class="sw-card sw-card-muted">Pivot Views <span aria-hidden="true">⌄</span></div><div class="sw-card sw-card-open"><h3>Write-back <span aria-hidden="true">⌃</span></h3><p class="sw-list-item">${data.report}${status}</p><div class="wb-side-actions">${button('Review', 'primary', focus)}</div></div><div class="sw-card sw-card-muted">Dashboards <span aria-hidden="true">⌄</span></div></aside>`;
  }
  /* changes: typed and unsent; grid: the numbers shown; active: the cell being typed into. */
  function sheet({ changes = [], grid = values(changes), sums = loadedTotals, active = '', notice = '' } = {}) {
    const edited = new Set(changes.map(change => change.cell));
    const rows = data.lineItems.map((item, row) => `<tr><th scope="row">${escape(item.name)}</th>${grid[row].map((value, period) => {
      const cell = data.columns[period] + (data.firstRow + row);
      return `<td class="wb-input${edited.has(cell) ? ' wb-edited' : ''}${cell === active ? ' wb-active' : ''}" data-cell="${cell}">${number(value)}</td>`;
    }).join('')}</tr>`).join('');
    return `${notice}<div class="wb-sheet"><dl class="wb-pages">${data.pages.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl><div class="wb-table-scroll"><table aria-label="Fictional ${data.report} report, whole US dollars"><thead><tr><th scope="col">Line Items</th>${data.periods.map(period => `<th scope="col">${period}</th>`).join('')}</tr></thead><tbody>${rows}<tr class="wb-total"><th scope="row">${data.totalLabel}</th>${sums.map(value => `<td>${number(value)}</td>`).join('')}</tr></tbody></table></div><ul class="wb-legend"><li><span class="wb-swatch wb-input" aria-hidden="true"></span>Shaded cells accept input</li><li><span class="wb-swatch wb-edited" aria-hidden="true"></span>Typed, not yet sent</li><li>Totals and formulas are read-only</li></ul></div><div class="sw-sheet-tabs"><span class="sw-active">${data.report}</span></div>`;
  }
  function pivotWindow(ticked) {
    const note = ticked
      ? 'Numbers only. Input turns on when you choose Apply Changes. The report is refreshed and the cells you can edit are shaded.'
      : 'Numbers only. Tick this, then choose Apply Changes. The report is refreshed when input is switched on.';
    return `<section class="sw-window wb-pivot" aria-label="Illustrative Repivot window"><div class="sw-window-title"><h3>Repivot · ${data.report}</h3><span aria-hidden="true">✕</span></div><dl class="wb-layout"><div><dt>Rows</dt><dd>Line Items</dd></div><div><dt>Columns</dt><dd>Time</dd></div><div><dt>Pages</dt><dd>Cost Center · Versions</dd></div></dl><div class="wb-writeback${ticked ? '' : ' sw-focus'}"><div class="wb-writeback-title"><h4>Writeback</h4><span class="wb-state${ticked ? ' wb-state-on' : ''}">${ticked ? 'On when applied' : 'Off'}</span></div><label class="wb-switch"><input type="checkbox" disabled${ticked ? ' checked' : ''}> Allow input in this report</label><p>${data.model} · ${note}</p></div><div class="sw-window-actions">${button('Cancel')}${button('Apply Changes', 'primary', ticked)}</div><p class="sw-caption">Illustration — sending is currently limited to Anaplan Workspace Administrators.</p></section>`;
  }
  function reviewWindow({ changes, focus = '', progress = -1 }) {
    const rows = changes.map(change => `<tr><th scope="row">${escape(change.name)}<small>${change.period} · ${change.cell}</small></th><td>${number(change.loaded)}</td><td>${number(change.loaded)}</td><td class="wb-typed">${number(change.typed)}</td></tr>`).join('');
    const checks = [`Sent ${changes.length} cells with your own Anaplan login`, ...changes.map(change => `Read back from Anaplan: ${escape(change.name)} · ${change.period} is ${number(change.typed)}`)];
    const sending = progress >= 0, confirmed = progress >= checks.length;
    const body = sending
      ? `<h4>${confirmed ? plural(changes.length) + ' confirmed in Anaplan' : 'Sending and confirming…'}</h4><ol class="sw-checks" aria-label="Send progress">${checks.map((text, index) => `<li${index < progress ? ' class="sw-checked"' : ''}>${text}</li>`).join('')}</ol>${confirmed ? '<p class="sw-strip sw-strip-ok wb-confirmed">✓ Confirmed. Each sent cell was read back from Anaplan and matches the value you typed.</p>' : ''}<div class="sw-window-actions">${button('Go to report', '', confirmed)}</div>`
      : `<h4>Review the changes in this report</h4><p class="wb-counts"><span><strong>${changes.length}</strong> ready to send</span><span><strong>0</strong> kept in the Sheet</span></p><div class="wb-table-scroll"><table aria-label="Fictional changes waiting to be sent"><thead><tr><th scope="col">Input</th><th scope="col">Loaded</th><th scope="col">In Anaplan</th><th scope="col">Typed value</th></tr></thead><tbody>${rows}</tbody></table></div><div class="sw-window-actions">${button('Go to report')}${button('Discard', '', focus === 'discard')}${button('Review again')}${button('Send ' + plural(changes.length), 'primary', focus === 'send')}</div>`;
    return `<section class="sw-window wb-review" aria-label="Illustrative Write back to Anaplan window"><div class="sw-window-title"><h3>Write back to Anaplan</h3><span aria-hidden="true">✕</span></div><div class="wb-review-card"><p class="wb-brand">APLAN4SHEETS <span class="wb-tag">WRITE BACK</span></p><h4 class="wb-report-name">${data.report}</h4><p>Input in this report · numbers only</p><p class="wb-connected"><span aria-hidden="true"></span>Connected as ${data.user}</p><hr>${body}</div></section>`;
  }
  const strip = (kind, text) => `<p class="sw-strip sw-strip-${kind}">${text}</p>`;
  const held = strip('warn', `<strong>Not refreshed: this report has ${sent.length} unsent input changes.</strong> Send or discard them from Extensions → aPlan4Sheets → Review input sheet changes, then refresh again.<span class="wb-refresh-status">Refresh finished: 0 completed, 1 not refreshed (unsent input changes)</span>`);

  function draw(index, state) {
    const done = state === 'done';
    switch (index) {
      case 0: return workspace(pivotWindow(done), '', true);
      case 1: return workspace(sheet({ notice: strip('info', 'Input is on. Type numbers into the shaded cells, then review and send them.') }), sidebar(0));
      case 2: {
        const typed = done ? sent : state === 'second' ? sent.slice(0, 1) : [];
        return workspace(sheet({ changes: typed, active: done ? '' : sent[typed.length].cell, notice: strip('info', typed.length ? `${plural(typed.length)} typed, not yet sent.` : 'Input is on. Type numbers into the shaded cells, then review and send them.') }), sidebar(typed.length));
      }
      case 3: return workspace(sheet({ changes: sent, notice: done ? held : strip('info', 'Refreshing this report…') }), sidebar(sent.length, done));
      case 4: return workspace(reviewWindow({ changes: sent, focus: 'send' }), '', true);
      case 5: return workspace(reviewWindow({ changes: sent, progress: { start: 0, sent: 1, first: 2, done: 3 }[state] }), '', true);
      case 6: return workspace(sheet({ grid: values(sent), sums: confirmedTotals, notice: strip('ok', `✓ ${sent.length} changes confirmed and read back from Anaplan. The report was refreshed, so ${data.totalLabel} is up to date.`) }), sidebar(0));
      default: return done
        ? workspace(sheet({ grid: values(sent), sums: confirmedTotals, notice: strip('ok', `Discarded 1 change. ${escape(discarded.name)} · ${discarded.period} is back to ${number(discarded.loaded)}. Nothing was sent to Anaplan.`) }), sidebar(0))
        : workspace(reviewWindow({ changes: [discarded], focus: 'discard' }), '', true);
    }
  }
  async function type(player, stage, change) {
    const cell = stage.querySelector(`[data-cell="${change.cell}"]`);
    cell.textContent = '';
    cell.classList.add('wb-edited');
    await player.typeText(cell, number(change.typed), 90);
  }
  const animate = {
    0: async ({ player }) => { await player.wait(1300); },
    2: async ({ stage, player, redraw }) => {
      await player.wait(500); await type(player, stage, sent[0]);
      await player.wait(350); redraw('second');
      await player.wait(350); await type(player, stage, sent[1]);
      await player.wait(300);
    },
    3: async ({ player }) => { await player.wait(1300); },
    5: async ({ player, redraw }) => { for (const state of ['sent', 'first']) { await player.wait(800); redraw(state); } await player.wait(800); },
    7: async ({ player }) => { await player.wait(1800); }
  };
  root.WriteBackDemo = {
    sent, discarded, loadedTotals, confirmedTotals,
    create() { return root.SilentWalkthrough.create({ data, stageId: 'writeBackStage', draw, animate }); }
  };
})(window);
