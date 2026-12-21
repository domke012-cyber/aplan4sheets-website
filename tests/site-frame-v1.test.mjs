import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const root = path.resolve(import.meta.dirname, '..');
const marketplace = 'https://workspace.google.com/marketplace/app/aplan4sheets/751768451107';
const navigation = ['/demos.html', '/guide.html', '/blog/', '/security.html', '/about.html', marketplace];
const pages = [
  'index.html', 'guide.html', 'demos.html', 'demo.html', 'about.html', 'security.html', 'privacy.html', 'terms.html', '404.html',
  ...fs.readdirSync(path.join(root, 'blog')).filter(name => name.endsWith('.html')).sort().map(name => `blog/${name}`)
];
// about.html gets its skip link with the About page rewrite (it changes that page's <main>); add it here when that lands.
const skipLinkPending = new Set(['about.html']);

const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const documentOf = file => new JSDOM(read(file)).window.document;
const hrefs = (document, selector) => [...document.querySelectorAll(selector)].map(link => link.getAttribute('href'));
const compact = html => html.replace(/\s+/g, ' ').trim();
const localFile = href => {
  const clean = href.split('#')[0].split('?')[0];
  return path.join(root, clean.endsWith('/') ? `${clean}index.html` : clean);
};

test('Every content page loads the shared frame', () => {
  assert.equal(pages.length, 16);
  for (const page of pages) {
    const document = documentOf(page);
    assert.ok(document.querySelector('link[rel="stylesheet"][href="/assets/site-v1.css"]'), `${page} links the site styles`);
    assert.equal(document.querySelector('link[href*="site-chrome"]'), null, `${page} gets the frame from the built stylesheet, not a second request`);
    assert.ok(document.querySelector('script[src="/assets/homepage-navigation-v1.js"][defer]'), `${page} defers the navigation script`);
    assert.equal(document.querySelectorAll('h1').length, 1, `${page} has one main heading`);
    assert.equal(document.querySelectorAll('main').length, 1, `${page} has one main landmark`);
  }
});

test('The header is the same on every content page, on desktop and on a phone', () => {
  for (const page of pages) {
    const document = documentOf(page);
    const nav = document.getElementById('homepageNav');
    assert.ok(nav, `${page} has the site header`);
    assert.equal(nav.getAttribute('aria-label'), 'Main navigation');
    assert.equal(document.querySelector('#homeBrand').getAttribute('href'), '/');
    assert.equal(document.querySelector('#homeBrand').textContent.trim(), 'aPlan4Sheets');
    assert.deepEqual(hrefs(document, '.home-nav-links a'), navigation, `${page} desktop links`);
    assert.deepEqual(hrefs(document, '#mobileMenu a'), navigation, `${page} phone links`);
    const toggle = document.getElementById('mobileMenuToggle');
    assert.equal(toggle.getAttribute('aria-controls'), 'mobileMenu');
    assert.ok(toggle.hasAttribute('hidden'), `${page} keeps the menu button hidden until the script runs`);
    assert.equal(document.getElementById('mobileMenu').hasAttribute('hidden'), false, `${page} keeps the links usable without the script`);
    const current = selector => [...document.querySelectorAll(`${selector} [aria-current]`)].map(link => `${link.getAttribute('href')} ${link.getAttribute('aria-current')}`);
    assert.ok(current('.home-nav-links').length <= 1, `${page} marks at most one current section`);
    assert.deepEqual(current('#mobileMenu'), current('.home-nav-links'), `${page} marks the same section in both menus`);
    for (const link of document.querySelectorAll('#homepageNav a[target="_blank"]')) assert.equal(link.getAttribute('rel'), 'noopener');
  }
});

test('The footer is identical on every content page and says who runs the site', () => {
  const reference = compact(documentOf('index.html').querySelector('footer.site-footer').innerHTML);
  for (const page of pages) {
    const document = documentOf(page);
    assert.equal(document.querySelectorAll('footer').length, 1, `${page} has one footer`);
    const footer = document.querySelector('footer.site-footer');
    assert.ok(footer, `${page} has the site footer`);
    assert.equal(compact(footer.innerHTML), reference, `${page} footer matches the home page footer`);
  }
  const footer = documentOf('index.html').querySelector('footer.site-footer');
  const text = footer.textContent.replace(/\s+/g, ' ');
  assert.match(text, /not affiliated with, endorsed by or sponsored by Anaplan, Inc\. or Google LLC/);
  assert.match(text, /Anaplan is a trademark of Anaplan, Inc\./);
  assert.ok(footer.querySelector('a[href="mailto:ryan.domke@aplan4sheets.com"]'));
  assert.deepEqual(hrefs(footer.ownerDocument, 'footer.site-footer nav a').filter(href => href.startsWith('/')),
    ['/demos.html', '/guide.html', '/about.html', '/blog/', '/security.html', '/privacy.html', '/terms.html']);
  for (const href of hrefs(footer.ownerDocument, 'footer.site-footer a').filter(href => href.startsWith('/'))) {
    assert.ok(fs.existsSync(localFile(href)), `${href} exists`);
  }
});

test('Keyboard users can skip the header', () => {
  for (const page of pages.filter(page => !skipLinkPending.has(page))) {
    const document = documentOf(page);
    const first = document.querySelector('body a[href]');
    const target = first.getAttribute('href');
    assert.match(target, /^#[\w-]+$/, `${page} starts with a skip link`);
    assert.match(first.textContent, /^Skip to /, `${page} skip link says where it goes`);
    assert.equal(document.getElementById(target.slice(1)).tagName, 'MAIN', `${page} skip link lands on the main content`);
  }
});

test('The built stylesheet carries the frame', () => {
  assert.match(read('assets/site-tailwind-v1.css'), /@import "\.\/site-chrome-v1\.css";/);
  const source = read('assets/site-chrome-v1.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const built = read('assets/site-v1.css');
  const classes = [...new Set([...source.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(match => match[1]))];
  assert.ok(classes.length > 40);
  for (const name of classes) assert.ok(built.includes(`.${name}`), `site-v1.css is missing .${name}: run npm run build:css`);
});

test('Shared frame styles keep a visible focus ring and do not hide content', () => {
  const css = read('assets/site-chrome-v1.css');
  assert.match(css, /:focus-visible\s*\{[^}]*outline:/);
  assert.match(css, /\.skip-link:focus\s*\{[^}]*transform:translateY\(0\)/);
  assert.match(css, /\(min-width:\s*900px\)/, 'the header switches layout at the width the navigation script uses');
  assert.doesNotMatch(css, /opacity:\s*0[;\s}]/, 'nothing in the frame starts invisible');
  assert.doesNotMatch(css, /@import/);
});
