// Facts checked against connector origin/main 4de1235b on 2026-11-29 (appsscript.json scopes,
// cloud-run/app.yaml WRITEBACK_MODE, schedule/connections.js Secret Manager, slides/create.js, index.js question logs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('no page denies write-back or says the connector never writes to Anaplan', () => {
  for (const f of ['security.html', 'about.html', 'terms.html']) {
    const t = read(f);
    assert.doesNotMatch(t, /does not write (back )?to Anaplan|Data flows one way/, f);
    assert.match(t, /write-back/i, f);
  }
});

test('permissions table matches the manifest: email only, no basic profile', () => {
  assert.doesNotMatch(read('security.html'), /basic profile/);
});

test('schedule deletion is not promised to remove server-side credentials', () => {
  const s = read('security.html'), p = read('privacy.html');
  assert.doesNotMatch(s, /deleting the schedule removes it|removes its definition and authentication record|cleared on sign-out or schedule deletion/);
  assert.doesNotMatch(p, /removes its local schedule definition and schedule authentication record/);
  assert.match(s, /Secret Manager/);
});

test('AI disclosures cover Slides data, question logging and the global endpoint', () => {
  const s = read('security.html');
  assert.match(s, /Export to Slides sends the selected sheet data/);
  assert.match(s, /first 80 characters of each AI Analyst question/);
  assert.match(s, /global endpoint/);
  assert.match(read('privacy.html'), /not used to train generalized AI models/);
});
