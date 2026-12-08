import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const root = path.resolve(import.meta.dirname, '..');
const origin = 'https://aplan4sheets.com/';
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const sitemap = read('sitemap.xml');
const entries = [...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map(([, loc, lastmod]) => ({loc, lastmod}));
const fileFor = loc => {
  const rel = loc.slice(origin.length);
  return rel === '' || rel.endsWith('/') ? `${rel}index.html` : rel;
};
const documentOf = file => new JSDOM(read(file)).window.document;
const meta = (document, name) => document.querySelector(`meta[name="${name}"], meta[property="${name}"]`)?.getAttribute('content') ?? null;
const htmlFiles = dir => fs.readdirSync(path.join(root, dir)).filter(name => name.endsWith('.html')).map(name => (dir ? `${dir}/${name}` : name));

test('The sitemap lists every public page once, with a real date', () => {
  assert.equal(entries.length, (sitemap.match(/<url>/g) || []).length, 'every entry has a location and a date');
  assert.equal(new Set(entries.map(entry => entry.loc)).size, entries.length, 'no address is listed twice');
  for (const {loc, lastmod} of entries) {
    assert.ok(loc.startsWith(origin), `${loc} is on the site`);
    assert.ok(fs.existsSync(path.join(root, fileFor(loc))), `${loc} has a file`);
    assert.match(lastmod, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(!Number.isNaN(Date.parse(lastmod)), `${loc} date is valid`);
  }
  const listed = new Set(entries.map(entry => fileFor(entry.loc)));
  const pages = [...htmlFiles(''), ...htmlFiles('blog'), ...htmlFiles('demo')].filter(file => file !== '404.html');
  for (const page of pages) assert.ok(listed.has(page), `${page} is in the sitemap`);
  assert.match(read('robots.txt'), /^Sitemap: https:\/\/aplan4sheets\.com\/sitemap\.xml$/m);
});

test('Every listed page has its own title, description, address and link preview', () => {
  const titles = new Map();
  for (const {loc} of entries) {
    const file = fileFor(loc);
    const document = documentOf(file);
    const title = document.title.trim();
    assert.ok(title.length >= 15 && title.length <= 70, `${file} title length ${title.length}`);
    assert.match(title, /aPlan4Sheets/, `${file} title names the product`);
    assert.equal(titles.has(title), false, `${file} shares its title with ${titles.get(title)}`);
    titles.set(title, file);
    const description = meta(document, 'description');
    assert.ok(description && description.length >= 70 && description.length <= 170, `${file} description length ${description?.length}`);
    assert.equal(document.querySelector('link[rel="canonical"]')?.getAttribute('href'), loc, `${file} canonical address`);
    assert.equal(document.documentElement.getAttribute('lang'), 'en');
    assert.notEqual(meta(document, 'robots'), 'noindex', `${file} can be indexed`);
    assert.ok(meta(document, 'og:title'), `${file} preview title`);
    assert.ok(meta(document, 'og:description'), `${file} preview description`);
    assert.equal(meta(document, 'og:url'), loc, `${file} preview address`);
    assert.equal(meta(document, 'twitter:card'), 'summary_large_image', `${file} large preview card`);
    const image = meta(document, 'og:image');
    assert.ok(image?.startsWith(origin), `${file} preview image is on the site`);
    assert.ok(fs.existsSync(path.join(root, image.slice(origin.length))), `${file} preview image exists`);
  }
});

test('Dates in the sitemap are not older than the dates the pages state', () => {
  const lastmod = Object.fromEntries(entries.map(entry => [fileFor(entry.loc), entry.lastmod]));
  for (const file of htmlFiles('blog').filter(file => file !== 'blog/index.html')) {
    const modified = read(file).match(/"dateModified":\s*"(\d{4}-\d{2}-\d{2})/)?.[1];
    assert.ok(modified, `${file} states when it was updated`);
    assert.ok(lastmod[file] >= modified, `${file}: sitemap ${lastmod[file]} is older than the page's ${modified}`);
    const visible = [...documentOf(file).querySelectorAll('.page-meta time')].map(time => time.getAttribute('datetime'));
    assert.ok(visible.includes(modified), `${file} shows its updated date to readers`);
  }
  const stated = {'privacy.html': /Last Updated: (\w+ \d{1,2}, \d{4})/, 'terms.html': /Last Updated: (\w+ \d{1,2}, \d{4})/, 'security.html': /Last reviewed: (\w+ \d{1,2}, \d{4})/};
  for (const [file, pattern] of Object.entries(stated)) {
    const text = documentOf(file).body.textContent;
    const date = new Date(`${text.match(pattern)[1]} UTC`).toISOString().slice(0, 10);
    assert.ok(lastmod[file] >= date, `${file}: sitemap ${lastmod[file]} is older than the page's ${date}`);
  }
});

test('The home page describes the product the same way in search and in link previews', () => {
  const document = documentOf('index.html');
  const description = meta(document, 'description');
  assert.equal(meta(document, 'og:description'), description);
  assert.equal(meta(document, 'twitter:description'), description);
  assert.ok(meta(document, 'google-site-verification'), 'search console verification stays in place');
  assert.doesNotMatch(read('index.html'), /aggregateRating|"ratingValue"|"reviewCount"/, 'no rating markup');
});

test('Structured data parses and breadcrumbs point at real pages', () => {
  for (const {loc} of entries) {
    const file = fileFor(loc);
    for (const script of documentOf(file).querySelectorAll('script[type="application/ld+json"]')) {
      const data = JSON.parse(script.textContent);
      for (const node of data['@graph'] || [data]) {
        if (node['@type'] !== 'BreadcrumbList') continue;
        const items = node.itemListElement;
        assert.equal(items[0].item, origin, `${file} trail starts at home`);
        assert.equal(items.at(-1).item, loc, `${file} trail ends on the page`);
        items.forEach((item, index) => {
          assert.equal(item.position, index + 1);
          assert.ok(fs.existsSync(path.join(root, fileFor(item.item))), `${file} trail step ${item.item} exists`);
        });
      }
    }
  }
});
