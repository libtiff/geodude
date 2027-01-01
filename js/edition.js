/* ES3-style early browser check. No dependencies or network detection.
   Current and Retro are the only editions; a manual choice overrides detection. */
(function () {
  var key = 'libtiff-edition';
  var query = String(window.location.search || '');
  var hash = String(window.location.hash || '');
  var ua = String(navigator.userAgent || '');
  var isDownloads = /downloads\.html$/i.test(window.location.pathname || '');
  var manual = /(?:^|[?&])edition=(current|retro)(?:&|$)/i.exec(query);
  function remembered() {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function remember(value) {
    if (value !== 'current' && value !== 'retro') return;
    try { window.localStorage.setItem(key, value); } catch (e) {}
  }
  window.LibtiffEdition = { remember: remember };
  var choice = manual ? manual[1].toLowerCase() : remembered();
  if (manual) remember(choice);
  var legacyConsole = /PlayStation[ _-]*(2|Portable)|\bPSP\b|\bPS2\b|PS2Browser|NetFront/i.test(ua);
  var capable = false;
  try {
    capable = typeof window.fetch === 'function' &&
      typeof window.Promise === 'function' &&
      typeof window.URL === 'function' &&
      typeof window.URLSearchParams === 'function' &&
      typeof Object.hasOwn === 'function' &&
      typeof window.AbortSignal.timeout === 'function' &&
      !!window.CSS && typeof window.CSS.supports === 'function' &&
      window.CSS.supports('display', 'grid') &&
      typeof document.createElement('dialog').showModal === 'function';
  } catch (e) {}
  if (choice === 'current' || (choice !== 'retro' && !legacyConsole && capable)) return;

  // Preserve the selected platform and main content anchors when switching.
  var aliases = {pc:'pc',windows:'pc',chrome:'chrome','chrome-extension':'chrome',
    ps2:'ps2',psp:'psp',android:'android',ha:'ha','home-assistant':'ha',homeassistant:'ha',
    hacks:'hacks',synology:'synology',scripts:'scripts'};
  var part = isDownloads ? /(?:^|[?&])platform=([a-z0-9-]+)(?:&|$)/i.exec(query) :
    /^#([a-z0-9-]+)(?:\/|$)/i.exec(hash);
  var code = part ? String(part[1]).toLowerCase() : '';
  var platform = Object.prototype.hasOwnProperty.call(aliases, code) ? aliases[code] : '';
  var target = 'retro/' + (platform ? platform + '.html' + (isDownloads ? '#downloads' : '') :
    (isDownloads ? 'downloads.html' : 'index.html' + (/^#(projects|support|videos|about|contact)$/i.test(hash) ? hash : '')));
  // Relative routes also work when Pages is hosted below /repository/.
  try { window.location.replace(target); } catch (e) { window.location.href = target; }
}());
