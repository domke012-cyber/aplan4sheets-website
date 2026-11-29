// Public security and privacy copy states commitments, not internal architecture (owner decision 2026-11-29):
// no internal service names, record types or regions beyond "Google Cloud in the United States". Secret Manager is
// named on purpose: "credentials are kept in a managed secret store" is the commitment reviewers look for.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const INTERNAL = /Firestore|Cloud Storage|Cloud Tasks|Cloud Logging|App Engine|Cloud Run|us-central1|Document Properties|connection record|execution lease|Claude handoff: pilot/i;

test('security page, privacy policy and the security FAQ name no internal services or record types', () => {
  for (const f of ['security.html', 'privacy.html']) assert.doesNotMatch(read(f), INTERNAL, f);
  const faq = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/<details id="faq-security"[\s\S]*?<\/details>/)[0];
  assert.doesNotMatch(faq, INTERNAL);
});

test('the high-level copy keeps the commitments reviewers check', () => {
  const s = read('security.html'), p = read('privacy.html');
  for (const t of [s, p]) {
    assert.match(t, /Secret Manager, encrypted, with access limited to the connector service and authorized administrators/);
    assert.match(t, /until you (ask us to delete them|request their deletion)/);
  }
  assert.match(s, /Google Cloud in the United States/);
  assert.match(s, /encrypts stored data at rest/);
});
