import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const { clips } = JSON.parse(read('assets/walkthrough-narration-v4.json'));
const pages = ['marketplace-install', 'oauth-setup', 'setup', 'pivot', 'multi-module', 'discovery', 'ux-formatting', 'schedule', 'llm-agent'];

for (const page of pages) {
  test(`${page}: readable text has one main heading, every narrated step and working links`, () => {
    const dom = new JSDOM(read(`demo/${page}.html`));
    try {
      const d = dom.window.document, section = d.getElementById('walkthrough-text');
      assert.equal(d.querySelectorAll('h1').length, 1);
      assert.ok(section.contains(d.querySelector('h1')));
      const narrated = clips.filter(c => new RegExp(`^${page}-\\d+\\.mp3$`).test(c.file)).map(c => c.text);
      const shown = [...section.querySelectorAll('li')].map(li => li.textContent);
      if (page === 'marketplace-install') { narrated.shift(); assert.match(shown.shift(), /^Find aPlan4Sheets/); }
      assert.ok(shown.length);
      assert.deepEqual(shown, narrated);
      for (const a of section.querySelectorAll('a[href^="/"]')) {
        const [file, id] = a.getAttribute('href').slice(1).split('#');
        assert.ok(fs.existsSync(path.join(root, file)), file);
        if (id) assert.match(read(file), new RegExp(`id="${id}"`));
      }
    } finally { dom.window.close(); }
  });
}

test('Readable text is hidden in embedded previews', () => {
  assert.match(read('assets/walkthrough-text-v1.css'), /\.embed-mode \.walkthrough-text \{ display:none; \}/);
});
