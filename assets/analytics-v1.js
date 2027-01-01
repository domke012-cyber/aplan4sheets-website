/* Google Analytics, loaded only after a visitor accepts it. Nothing is requested from Google Analytics and no
   analytics cookie is set before that. With no measurement ID, this file does nothing and shows no banner. */
(() => {
  const ID = 'G-CXS2J673W2'; // GA4 measurement ID for the aplan4sheets.com web stream (public, not a secret).
  const KEY = 'a4s-analytics-consent';
  const MARKET = 'workspace.google.com/marketplace/app/aplan4sheets';
  // Live site only, and never inside the demo previews embedded in the setup guide.
  if (!ID || !/(^|\.)aplan4sheets\.com$/.test(location.hostname) || window.top !== window.self) return;

  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const save = value => { try { localStorage.setItem(KEY, value); } catch { /* Storage blocked: ask again next time. */ } };
  let loaded = false, banner = null, opener = null;

  function gtag() { window.dataLayer.push(arguments); }

  function load() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.append(script);
  }

  function clearCookies() {
    const parent = location.hostname.split('.').slice(-2).join('.');
    for (const entry of document.cookie.split(';')) {
      const name = entry.split('=')[0].trim();
      if (!/^_ga(_|$)/.test(name)) continue;
      for (const domain of ['', '; domain=' + location.hostname, '; domain=.' + parent]) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + domain;
      }
    }
  }

  function close() {
    banner?.remove();
    banner = null;
    opener?.focus();
    opener = null;
  }

  function choose(accepted) {
    save(accepted ? 'granted' : 'denied');
    close();
    if (accepted) return load();
    window['ga-disable-' + ID] = true;
    clearCookies();
    if (loaded) location.reload(); // Drop the tag that is already running.
  }

  function ask() {
    if (banner) return;
    banner = document.createElement('section');
    banner.className = 'a4s-consent';
    banner.setAttribute('aria-label', 'Cookie choice');
    banner.innerHTML = '<p>We would like to use Google Analytics cookies to see which pages are visited and how often the install link is used. <a href="/privacy.html#website-analytics">Privacy Policy</a></p>'
      + '<div><button type="button" data-consent="no">Decline</button><button type="button" data-consent="yes">Accept</button></div>';
    banner.querySelector('[data-consent="no"]').addEventListener('click', () => choose(false));
    banner.querySelector('[data-consent="yes"]').addEventListener('click', () => choose(true));
    document.body.append(banner);
  }

  function addStyles() {
    const style = document.createElement('style');
    style.textContent = `
.a4s-consent { position:fixed; z-index:20000; left:16px; right:16px; bottom:16px; max-width:640px; margin:auto; padding:16px 18px; display:flex; flex-wrap:wrap; align-items:center; gap:12px 20px; background:#fff; color:#1a2744; border:1px solid #cfd8e2; border-radius:12px; box-shadow:0 12px 36px rgb(26 39 68 / 24%); font:400 14px/1.5 Inter,system-ui,sans-serif; }
.a4s-consent p { flex:1 1 300px; margin:0; }
.a4s-consent a { color:#0b7544; text-decoration:underline; }
.a4s-consent div { display:flex; flex:1 0 auto; gap:10px; }
.a4s-consent button { flex:1; min-height:44px; padding:10px 20px; border:1px solid #1a2744; border-radius:8px; background:#fff; color:#1a2744; font:600 14px/1.4 Inter,system-ui,sans-serif; cursor:pointer; }
.a4s-consent button:hover { background:#edf2f8; }
.a4s-consent :focus-visible,.a4s-cookie-settings:focus-visible { outline:3px solid #155bd0; outline-offset:3px; }
.a4s-cookie-settings { padding:0; border:0; background:none; color:inherit; font:inherit; text-decoration:underline; text-underline-offset:3px; cursor:pointer; }`;
    document.head.append(style);
  }

  function addSettings() {
    const footer = document.querySelector('body > footer');
    if (footer) {
      const line = document.createElement('p');
      line.style.cssText = 'margin:12px 0 0; text-align:center; font-size:12px; color:#9ca3af;';
      line.innerHTML = '<button type="button" class="a4s-cookie-settings" data-cookie-settings>Cookie settings</button>';
      footer.append(line);
    }
    document.addEventListener('click', event => {
      const button = event.target.closest?.('[data-cookie-settings]');
      if (button) { ask(); opener = button; banner.querySelector('button').focus(); }
    });
  }

  function trackInstallClicks() {
    document.addEventListener('click', event => {
      const target = event.target.closest?.('a[href], button[onclick]');
      const link = target && (target.getAttribute('href') || target.getAttribute('onclick'));
      if (!loaded || !link || !link.includes(MARKET)) return;
      gtag('event', 'marketplace_click', { link_text: target.textContent.trim().slice(0, 60) });
    }, true);
  }

  function start() {
    addStyles();
    addSettings();
    trackInstallClicks();
    const choice = read();
    if (choice === 'granted') load();
    // A browser-level opt-out counts as a decline, unless the visitor has accepted here.
    else if (choice !== 'denied' && !navigator.globalPrivacyControl) ask();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
