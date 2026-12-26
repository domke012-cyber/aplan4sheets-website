/* Read-only dashboard illustrations; interaction belongs to the shared player. */
(function (root) {
  'use strict';
  const data = root.DashboardsData;
  const round = value => Math.round(value * 10) / 10;
  const sum = (rows, key) => round(rows.reduce((total, row) => total + row[key], 0));
  const change = row => round(row.forecast - row.budget);
  const plain = value => value.toFixed(1);
  const signed = value => (value < 0 ? '−' : '+') + Math.abs(value).toFixed(1);
  const money = value => '$' + value.toFixed(1) + 'M';
  const signedMoney = value => (value < 0 ? '−$' : '+$') + Math.abs(value).toFixed(1) + 'M';
  const escape = text => String(text).replace(/&/g, '&amp;');
  const totals = { budget: sum(data.groups, 'budget'), forecast: sum(data.groups, 'forecast') };
  totals.change = round(totals.forecast - totals.budget);
  totals.percent = (totals.change / totals.budget * 100).toFixed(1);
  const button = (text, style = '', focus = false) => `<button type="button" disabled class="sw-mock-button${style ? ' sw-' + style : ''}${focus ? ' sw-focus' : ''}">${text}</button>`;

  function header() {
    return `<div class="sw-sheet-header"><span class="sw-sheets-symbol" aria-hidden="true"></span><div><strong>FY27 reporting workbook · ${data.model}</strong><p>File　Edit　View　Insert　Format　Data　Tools　Extensions</p></div><span class="sw-demo-tag">ILLUSTRATION</span></div>`;
  }
  function sidebar({ created = false, confirmed = '', focus = true } = {}) {
    const mine = created
      ? `<p class="sw-list-item${focus ? ' sw-focus' : ''}">${data.dashboard.title}<small>Last confirmed ${confirmed}</small></p>`
      : '<p class="sw-list-empty">No dashboards yet.</p>';
    const shared = data.shared.map(item => `<p class="sw-list-item">${item.title}<small>${item.detail}</small></p>`).join('');
    return `<aside class="sw-sidebar" aria-label="Illustrative aPlan4Sheets sidebar"><div class="sw-sidebar-brand">aPlan4Sheets <span>EXAMPLE</span></div><div class="sw-model-label">CONNECTED MODEL</div><div class="sw-model-name">${data.model}</div><div class="sw-card sw-card-muted">Pivot Views <span aria-hidden="true">⌄</span></div><div class="sw-card sw-card-open"><h3>Dashboards <span aria-hidden="true">⌃</span></h3>${button('New dashboard', 'primary', focus && !created)}<p class="sw-list-label">My dashboards</p>${mine}<p class="sw-list-label">Shared with workbook</p>${shared}</div><div class="sw-card sw-card-muted">AI Analyst <span aria-hidden="true">⌄</span></div></aside>`;
  }
  function emptySheet(note) {
    return `<div class="sw-empty-sheet"><div class="sw-sheet-columns" aria-hidden="true">A　　　　　 B　　　　　 C　　　　　 D　　　　　 E</div><div class="sw-empty-note">${note}</div></div>`;
  }
  function tabs(active, names = ['Sheet1', 'Opex bridge source']) {
    return `<div class="sw-sheet-tabs">${names.map(name => `<span${name === active ? ' class="sw-active"' : ''}>${name}</span>`).join('')}</div>`;
  }
  function workspace(content, side = '', modal = false, extra = '') {
    return `${header()}<div class="sw-workspace${modal ? ' sw-modal' : ''}${extra}"><div class="sw-sheet-area">${content}</div>${side}</div>`;
  }

  function requestWindow(state) {
    const done = state === 'done';
    return `<section class="sw-window" aria-label="Illustrative New dashboard window"><div class="sw-window-title"><h3>New dashboard</h3><span aria-hidden="true">✕</span></div><p class="db-field-label">Describe the comparison you want</p><p class="db-request" id="dbRequest">${done ? data.request : ''}</p><p>For example, a bridge between two versions of expense, headcount or revenue.</p><div class="sw-window-actions">${button('Cancel')}${button('Create dashboard', 'primary', done)}</div><p class="sw-caption">Illustration — your own request is sent only when you choose Create dashboard in the installed connector.</p></section>`;
  }
  function scopeWindow(state) {
    const reached = { start: 0, read: 1, reconciled: 2, done: 3 }[state];
    const checks = [
      'Read from Anaplan for the confirmed scope',
      `Reconciled to Anaplan totals: ${data.dashboard.opening} ${money(totals.budget)} · ${data.dashboard.closing} ${money(totals.forecast)} · movements ${signed(totals.change)}`,
      'Dashboard saved to this workbook'
    ];
    return `<section class="sw-window" aria-label="Illustrative dashboard scope and reconciliation"><div class="sw-window-title"><h3>New dashboard</h3><span aria-hidden="true">✕</span></div><p>Your request was understood as:</p><dl class="db-scope">${data.scope.map(([term, value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`).join('')}</dl><ol class="sw-checks" aria-label="Creation progress">${checks.map((text, index) => `<li${index < reached ? ' class="sw-checked"' : ''}>${text}</li>`).join('')}</ol><p class="sw-caption">A request that cannot be reconciled to Anaplan stops with an explanation instead of producing a dashboard.</p></section>`;
  }

  function bars(selected, focus) {
    const zero = 18, scale = 82 / 3.5;
    return `<ul class="db-bars" aria-label="Movements by functional area, USD millions">${data.groups.map(group => {
      const delta = change(group), width = round(Math.abs(delta) * scale);
      const left = delta < 0 ? round(zero - width) : zero;
      const isSelected = group.name === selected;
      return `<li class="db-bar-row${isSelected ? ' db-selected' : ''}${focus && group.costCenters ? ' sw-focus' : ''}"><span class="db-bar-label">${escape(group.name)}</span><span class="db-track" aria-hidden="true"><span class="db-bar ${delta < 0 ? 'db-down' : 'db-up'}" style="left:${left}%;width:${width}%"></span></span><span class="db-bar-value">${signed(delta)}</span></li>`;
    }).join('')}</ul>`;
  }
  function drill(group) {
    const rows = group.costCenters.map(center => `<tr><th scope="row">${center.name}</th><td>${plain(center.budget)}</td><td>${plain(center.forecast)}</td><td>${signed(change(center))}</td></tr>`).join('');
    return `<div class="db-drill"><p class="db-kicker">DRILL-DOWN</p><div class="db-drill-title"><h4>${group.name} · ${signedMoney(change(group))}</h4><span>← All functional areas</span></div><div class="db-table-scroll"><table aria-label="Fictional ${group.name} cost centers, USD millions"><thead><tr><th scope="col">Cost center</th><th scope="col">${data.dashboard.opening}</th><th scope="col">${data.dashboard.closing}</th><th scope="col">Change</th></tr></thead><tbody>${rows}<tr class="db-total"><th scope="row">${group.name}</th><td>${plain(sum(group.costCenters, 'budget'))}</td><td>${plain(sum(group.costCenters, 'forecast'))}</td><td>${signed(round(sum(group.costCenters, 'forecast') - sum(group.costCenters, 'budget')))}</td></tr></tbody></table></div><p class="db-drill-note">Totals reconciled to Anaplan · View source opens the rows in Sheets</p></div>`;
  }
  function kpis() {
    return `<div class="db-kpis"><div class="db-kpi"><p>${data.dashboard.opening}</p><strong>${money(totals.budget)}</strong></div><span class="db-arrow" aria-hidden="true">→</span><div class="db-kpi"><p>${data.dashboard.closing}</p><strong>${money(totals.forecast)}</strong></div><div class="db-kpi"><p>Change</p><strong>${signedMoney(totals.change)}</strong><span class="db-kpi-note"><span class="db-up-mark" aria-hidden="true">▲</span> +${totals.percent}% · Unfavorable</span></div></div>`;
  }
  function dashboard({ drilled = false, confirmed = data.dashboard.confirmed, focus = '', status = '' } = {}) {
    const sales = data.groups[0];
    return `<section class="sw-window sw-wide db-window" aria-label="Illustrative dashboard window"><header class="db-head"><div><p class="db-kicker">DASHBOARD · ${data.model.toUpperCase()}</p><h3>${data.dashboard.title}</h3><p class="db-sub">${data.dashboard.subtitle}</p></div><div class="db-actions"><span class="db-confirmed${status === 'updated' ? ' db-updated' : ''}">Last confirmed <strong>${confirmed}</strong></span>${button('Refresh', '', focus === 'refresh')}${button('View source', '', focus === 'source')}${button('Present', 'dark', focus === 'present')}</div></header>${status === 'reading' ? '<p class="sw-strip sw-strip-info db-status">Re-reading the same scope from Anaplan…</p>' : ''}${status === 'updated' ? '<p class="sw-strip sw-strip-ok db-status">✓ Same scope re-read and reconciled to Anaplan totals. No figures changed.</p>' : ''}<div class="db-tabs">${data.dashboard.views.map((view, index) => `<span${index === 0 ? ' class="db-tab-active"' : ''}>${view}</span>`).join('')}</div>${kpis()}<div class="db-body${drilled ? ' db-drilled' : ''}"><div class="db-movements"><div class="db-movements-title"><h4>Movements from ${data.dashboard.opening} to ${data.dashboard.closing}</h4><p class="db-legend"><span class="db-up-mark" aria-hidden="true">▲</span> Increase <span class="db-down-mark" aria-hidden="true">▼</span> Decrease</p></div>${bars(drilled ? sales.name : '', focus === 'group')}</div>${drilled ? drill(sales) : ''}</div></section>`;
  }
  function sourceSheet() {
    const sales = data.groups[0];
    const rows = sales.costCenters.map((center, index) => `<tr class="db-source-selected"><td class="db-row-number" aria-hidden="true">${index + 2}</td><td>${sales.name}</td><th scope="row">${center.name}</th><td>${plain(center.budget)}</td><td>${plain(center.forecast)}</td><td>${signed(change(center))}</td></tr>`).join('');
    return `<p class="sw-strip sw-strip-info">View source selected rows 2 to 4: the ${sales.name} cost centers behind ${signed(change(sales))} in the dashboard.</p><div class="db-table-scroll db-source"><table aria-label="Fictional dashboard source rows, USD millions"><thead><tr><td class="db-row-number" aria-hidden="true">1</td><th scope="col">Functional area</th><th scope="col">Cost center</th><th scope="col">${data.dashboard.opening}</th><th scope="col">${data.dashboard.closing}</th><th scope="col">Change</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  function present() {
    const rows = data.groups.map(group => `<tr><th scope="row">${escape(group.name)}</th><td>${plain(group.budget)}</td><td>${plain(group.forecast)}</td><td>${signed(change(group))}</td></tr>`).join('');
    return `<section class="sw-window sw-wide db-present" aria-label="Illustrative dashboard presentation"><div class="db-present-bar"><span>PRESENTING · ${data.model.toUpperCase()}</span>${button('Full screen')}${button('Exit')}</div><h3>${data.dashboard.title}</h3><p class="db-sub">${data.dashboard.subtitle} · Last confirmed ${data.dashboard.refreshed}</p>${kpis()}<div class="db-table-scroll"><table aria-label="Fictional bridge by functional area, USD millions"><thead><tr><th scope="col">Functional area</th><th scope="col">${data.dashboard.opening}</th><th scope="col">${data.dashboard.closing}</th><th scope="col">Change</th></tr></thead><tbody>${rows}<tr class="db-total"><th scope="row">Total operating expense</th><td>${plain(totals.budget)}</td><td>${plain(totals.forecast)}</td><td>${signed(totals.change)}</td></tr></tbody></table></div></section>`;
  }

  function draw(index, state) {
    const done = state === 'done';
    switch (index) {
      case 0: return workspace(emptySheet('Dashboards are read from Anaplan and open in a window inside Sheets. Choose New dashboard in the sidebar to begin.') + tabs('Sheet1', ['Sheet1']), sidebar());
      case 1: return workspace(requestWindow(state), '', true);
      case 2: return workspace(scopeWindow(state), '', true);
      case 3: return workspace(dashboard(), '', true);
      case 4: return workspace(dashboard({ drilled: done, focus: done ? '' : 'group' }), '', true);
      case 5: return workspace(sourceSheet() + tabs('Opex bridge source'), sidebar({ created: true, confirmed: data.dashboard.confirmed, focus: false }), false, ' db-source-step');
      case 6: return workspace(dashboard({ drilled: true, confirmed: done ? data.dashboard.refreshed : data.dashboard.confirmed, focus: state === 'start' ? 'refresh' : '', status: done ? 'updated' : state === 'reading' ? 'reading' : '' }), '', true);
      case 7: return workspace(present(), '', true);
      default: return workspace(emptySheet('The dashboard is saved with this workbook. Open it again from My dashboards in the sidebar.') + tabs('Sheet1'), sidebar({ created: true, confirmed: data.dashboard.refreshed }));
    }
  }
  const animate = {
    1: async ({ stage, player }) => { await player.wait(400); await player.typeText(stage.querySelector('#dbRequest'), data.request, 22); await player.wait(300); },
    2: async ({ player, redraw }) => { for (const state of ['read', 'reconciled']) { await player.wait(800); redraw(state); } await player.wait(800); },
    4: async ({ player }) => { await player.wait(1300); },
    6: async ({ player, redraw }) => { await player.wait(900); redraw('reading'); await player.wait(1300); }
  };
  root.DashboardsDemo = {
    totals,
    create() { return root.SilentWalkthrough.create({ data, stageId: 'dashboardsStage', draw, animate }); }
  };
})(window);
