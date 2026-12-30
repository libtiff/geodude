{
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  /* ---------- Drawings, used until a project has a real screenshot ---------- */

  const rects = (list, fill, r = 0) => list.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`).join('');
  const ART = {
    clips: `<rect width="320" height="240" fill="#fff"/><rect x="20" y="20" width="280" height="34" rx="9" fill="#e9e4ff"/><rect x="20" y="66" width="280" height="38" rx="9" fill="#5a2ff5"/>
      <g font-size="15" fill="#1d1433"><text x="34" y="42">Search clips</text><text x="34" y="90" fill="#fff">git rebase -i HEAD~3</text><text x="34" y="134">#ff6a4d</text><text x="34" y="172">Meeting moved to 14:30</text><text x="34" y="210">192.168.1.20</text></g>
      <rect x="270" y="120" width="18" height="18" rx="5" fill="#ff6a4d"/>`,
    terminal: `<rect width="320" height="240" fill="#1d1433"/><g font-family="ui-monospace,Consolas,monospace" font-size="14" fill="#fff"><text x="24" y="42">$ portwatch</text>
      <text x="24" y="78" fill="#cdc2ff">port</text><text x="94" y="78" fill="#cdc2ff">process</text><text x="24" y="104">22</text><text x="94" y="104">sshd</text><text x="24" y="128">5432</text><text x="94" y="128">postgres</text>
      <text x="24" y="152" fill="#ff8f78">8080</text><text x="94" y="152" fill="#ff8f78">node  (new)</text><text x="24" y="192">watching</text></g><rect x="98" y="180" width="9" height="16" fill="#cdc2ff"/>`,
    video: `<rect width="320" height="240" fill="#ff9f7a"/><rect y="70" width="320" height="60" fill="#ffc3a3"/><circle cx="214" cy="112" r="38" fill="#fff1e6"/>
      <path d="M0 132 60 84l44 34 50-52 66 62 40-24 60 40v96H0z" fill="#8a5bd6"/><path d="M0 162 70 128l70 30 80-24 100 36v70H0z" fill="#51339c"/>
      ${rects([[0, 196, 320, 44]], '#1d1433')}${rects([[52, 215, 210, 6]], '#5d4d8f', 3)}${rects([[52, 215, 92, 6]], '#cdc2ff', 3)}<circle cx="144" cy="218" r="8" fill="#cdc2ff"/>
      <path d="M22 208v20l17-10z" fill="#fff"/><text x="272" y="223" fill="#fff" font-size="15">1:24</text>`,
    browser: `<rect width="320" height="240" fill="#fff"/>${rects([[0, 0, 320, 36]], '#cdc2ff')}${rects([[14, 8, 292, 20]], '#fff', 10)}<text x="26" y="23" font-size="13" fill="#1d1433">http://theoldnet.com</text>
      <text x="18" y="74" font-size="30" font-weight="700" fill="#5a2ff5">The old net</text>${rects([[18, 88, 284, 3]], '#ff6a4d')}${rects([[18, 106, 160, 7], [18, 122, 174, 7], [18, 138, 148, 7], [18, 154, 166, 7]], '#a9a3bd', 3)}
      ${rects([[18, 186, 88, 7], [18, 204, 110, 7]], '#5a2ff5', 3)}${rects([[212, 106, 90, 70]], '#cdc2ff', 6)}<path d="M228 162l22-32 14 18 9-10 14 24z" fill="#1d1433"/>`,
    chat: `<rect width="320" height="240" fill="#3a2d63"/>${rects([[0, 0, 92, 240]], '#51418a')}${rects([[6, 40, 80, 24]], '#5a2ff5', 6)}
      <g font-size="13" fill="#fff"><text x="12" y="26"># general</text><text x="12" y="56"># homebrew</text><text x="12" y="86"># plugins</text><text x="12" y="130">Voice</text></g>
      <g font-size="15" fill="#fff"><text x="142" y="42" fill="#cdc2ff">player_one</text><text x="142" y="60">is this really a ps2</text><text x="142" y="102" fill="#ff9a85">ee_core</text><text x="142" y="120">yes. be patient</text></g>
      ${rects([[106, 28, 28, 28]], '#cdc2ff', 14)}${rects([[106, 88, 28, 28]], '#ff6a4d', 14)}${rects([[14, 146, 5, 12], [23, 140, 5, 24], [32, 148, 5, 8], [41, 143, 5, 18]], '#cdc2ff', 2)}
      ${rects([[106, 200, 200, 26]], '#1d1433', 8)}<text x="116" y="218" font-size="13" fill="#cdc2ff">Message # homebrew</text>`,
    tabs: `<rect width="320" height="240" fill="#f1edff"/>${rects([[24, 24, 272, 40], [24, 74, 272, 40]], '#fff', 10)}${rects([[24, 124, 272, 40]], '#ffd9d0', 10)}
      ${rects([[38, 36, 16, 16], [38, 86, 16, 16]], '#5a2ff5', 5)}${rects([[38, 136, 16, 16]], '#ff6a4d', 5)}${rects([[66, 40, 130, 8], [66, 90, 100, 8], [66, 140, 130, 8]], '#a99cd8', 4)}
      <text x="222" y="149" font-size="13" fill="#1d1433">Duplicate</text>${rects([[24, 180, 272, 38]], '#5a2ff5', 10)}<text x="126" y="204" font-size="15" font-weight="700" fill="#fff">Sweep tabs</text>`,
    reader: `<rect width="320" height="240" fill="#fff"/>${rects([[40, 34, 180, 16]], '#1d1433', 5)}${rects([[40, 70, 240, 8], [40, 88, 226, 8], [40, 106, 236, 8], [40, 124, 160, 8], [40, 156, 232, 8], [40, 174, 240, 8], [40, 192, 120, 8]], '#b9b0d6', 4)}
      <path d="M12 98h18l8 12-8 12H12z" fill="#ff6a4d"/>`,
    code: `<rect width="320" height="240" fill="#1d1433"/><g font-family="ui-monospace,Consolas,monospace" font-size="13" fill="#fff"><text x="22" y="50" fill="#a99cd8">/* before (simplified) */</text>
      <text x="22" y="76" fill="#ff8f78">(int32_t)v &lt; JS_ATOM_END</text><text x="22" y="134" fill="#a99cd8">/* after */</text><text x="22" y="160">(v &amp; JS_ATOM_TAG_INT)</text><text x="22" y="182">  || v &lt; JS_ATOM_END</text></g>`,
  };
  const PORTRAIT = { // 240 by 440, for phones
    journal: `<rect width="240" height="440" fill="#f1edff"/><text x="22" y="82" font-size="30" font-weight="700" fill="#1d1433">Today</text>
      ${rects([[16, 104, 208, 92]], '#5a2ff5', 18)}${rects([[16, 208, 208, 72], [16, 292, 208, 72]], '#fff', 18)}${rects([[34, 126, 150, 8], [34, 146, 172, 8], [34, 166, 96, 8]], '#fff', 4)}
      ${rects([[34, 230, 150, 8], [34, 250, 100, 8], [34, 314, 164, 8], [34, 334, 120, 8]], '#a99cd8', 4)}<circle cx="192" cy="374" r="27" fill="#ff6a4d"/><path d="M192 362v24M180 374h24" stroke="#fff" stroke-width="4"/>`,
    dim: `<rect width="240" height="440" fill="#2b1f4a"/><circle cx="120" cy="170" r="58" fill="#cdc2ff"/><circle cx="147" cy="152" r="52" fill="#2b1f4a"/>
      ${rects([[28, 308, 184, 14]], '#5d4d8f', 7)}${rects([[28, 308, 54, 14]], '#cdc2ff', 7)}<circle cx="82" cy="315" r="16" fill="#fff"/>`,
  };
  const picture = p => {
    if (SiteData.safe(p.image)) return `<img class="art" src="${esc(p.image)}" alt="${esc(p.title)} running">`;
    const tall = type === 'android', art = (tall ? PORTRAIT : ART)[p.art], [w, h] = tall ? [240, 440] : [320, 240];
    return `<svg class="art" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(art ? `Drawing of ${p.title}` : p.title)}">${art
      || `<rect width="${w}" height="${h}" fill="#e9e4ff"/><circle cx="${w - 40}" cy="${h - 30}" r="90" fill="#cdc2ff"/><text x="24" y="86" font-size="32" font-weight="700" fill="#5a2ff5">${esc(p.lang || 'Code')}</text>`}</svg>`;
  };

  /* ---------- Types: each shows its picture in its own device ---------- */

  const windowFrame = p => `<div class="window"><div class="bar"><b>${esc(p.title)}</b><svg viewBox="0 0 66 12" width="66" aria-hidden="true"><path d="M1 6h10M28 1h10v10H28zM55 1l10 10M65 1 55 11" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></div>${picture(p)}</div>`;
  const frames = {
    pc: windowFrame,
    chrome: p => `<div class="ext"><div class="toolbar" aria-hidden="true"><i></i><b>${esc(p.title[0])}</b></div><div class="popup">${picture(p)}</div></div>`,
    ps2: p => `<div class="set">${picture(p)}</div>`,
    psp: p => `<div class="handheld"><div class="handheld-pad" aria-hidden="true">✚</div><div class="handheld-screen">${picture(p)}</div><div class="handheld-buttons" aria-hidden="true">••<br>••</div></div>`,
    android: p => `<div class="phone">${picture(p)}</div>`,
  };
  const TYPES = Object.fromEntries(Object.entries(SiteData.platforms).map(([k,v])=>[k,{...v,frame:frames[k]||windowFrame}]));
  const ICONS = {
    pc: '<rect x="2.5" y="4" width="19" height="12.5" rx="2"/><path d="M8.5 20.5h7M12 16.5v4"/>',
    chrome: '<rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="M2.5 9h19M6 6.5h.01M9 6.5h.01M12 6.5h6"/>',
    ps2: '<path d="M7.5 7h9c3 0 4.5 2.5 5 6.5.4 3-.6 5-2.3 5-1.9 0-2.7-3-4.2-3H9c-1.5 0-2.3 3-4.2 3-1.7 0-2.7-2-2.3-5C3 9.5 4.5 7 7.5 7z"/><path d="M8 9.7v3.6M6.2 11.5h3.6M15 12.5h.01M17.5 10.5h.01"/>',
    psp: '<rect x="1.5" y="6" width="21" height="12" rx="5"/><rect x="7" y="8.5" width="10" height="7" rx="1"/><path d="M4.5 10.5v3M3 12h3M19.5 11h.01M20.5 13h.01"/>',
    android: '<rect x="6" y="2.5" width="12" height="19" rx="2.8"/><path d="M10.5 18.5h3"/>',
    ha: '<path d="M3 10.5 12 3l9 7.5V21H3z"/><path d="M8 16h8M12 12v4"/><circle cx="12" cy="10" r="1.5"/>',
    synology: '<rect x="3" y="3.5" width="18" height="8" rx="2"/><rect x="3" y="12.5" width="18" height="8" rx="2"/><path d="M6.5 7.5h8M6.5 16.5h8M18 7.5h.01M18 16.5h.01"/>',
    scripts: '<rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="m6 9 3 3-3 3m6 0h5"/>',
    hacks: '<path d="M9 3h6M10 3v6.5L4.7 18.2A1.9 1.9 0 0 0 6.3 21h11.4a1.9 1.9 0 0 0 1.6-2.8L14 9.5V3M7.3 14.5h9.4"/>',
  };
  const icon = k => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
  async function addReleases(p) {
    const {assets,changelog} = await SiteData.releases(p);
    if(changelog.length) p.changelog = changelog;
    // Manual downloads always win; compatible packaged assets are not confused with source.
    const manual = SiteData.manualFiles(p)[0];
    const a = assets.find(f => f.compatible && !f.prerelease) || assets.find(f=>f.compatible);
    p.file = manual || a || null;
    p.assets = assets;
  }

  /* ---------- The projects module ---------- */

  let projects = SiteData.manual(), type = 'pc', open = null, pluggedIn = () => {};
  const projectDialog = $('project-dialog'), projectSearch = $('project-search');
  let projectTrigger = null;
  const inType = t => {
    const all = projects.filter(p => SiteData.inPlatform(p,t) && (SITE.showSamples || !p.sample)), real = all.filter(p => !p.sample);
    return real.length ? real : all; // samples stay only while a type has nothing real
  };

  function button(p) {
    if (p.article) return '';
    const f = SiteData.manualFiles(p)[0] || p.file;
    if (f) return `<a class="get" href="${esc(f.url)}" data-track="${f.kind==='store'?'store_click':'download_click'}" data-project="${esc(SiteTelemetry.key(p))}" data-placement="project" data-show-support="download-support-note" ${f.kind === "store" ? 'target="_blank" rel="noopener noreferrer"' : "download"}>${esc(f.kind==='store'?f.label:'Download — Free')}</a><span>${esc(f.detail || f.version || '')}</span>`;
    if (p.sample) return `<button class="get" id="sample-get" type="button">Download</button><span id="sample-note">${esc(p.changelog?.[0]?.version || '')}</span>`;
    return `<button class="get" type="button" disabled>${p.loading ? 'Checking releases' : p.releaseError ? 'Release check unavailable' : 'No download yet'}</button>`;
  }
  function changelog(p) {
    if (p.article) return '';
    return `<details class="log project-history"><summary>Changelog</summary>${p.changelog?.length ? `<ol>${p.changelog.map(c => `<li><p><b>${esc(c.version)}</b>${c.date ? `<span>${esc(c.date)}</span>` : ''}</p>
      <ul>${(c.changes.length ? c.changes : ['No notes for this release.']).map(x => `<li>${esc(x)}</li>`).join('')}</ul></li>`).join('')}</ol>` : `<p>${p.loading ? 'Loading releases from GitHub.' : 'No releases yet.'}</p>`}</details>`;
  }
  function drawDetail() {
    const p = open;
    if (!p) return;
    const hasPreview = !!(p.art || SiteData.safe(p.image));
    $('project-dialog-title').textContent = p.title;
    $('project-dialog-type').textContent = TYPES[type].label + (p.sample ? ' · Sample' : '');
    $('detail').classList.toggle('no-preview', !hasPreview);
    $('detail').innerHTML = `${hasPreview ? `<div class="device">${TYPES[type].frame(p)}</div>` : ''}
      <div class="info">${p.meta ? `<p class="meta">${esc(p.meta)}</p>` : ''}
        <p>${esc(p.text || 'No description yet.')}</p>
        ${p.notes?.length ? `<ul>${p.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
        ${p.compatibility?.length ? `<div class="technical-notes"><h4>Compatibility</h4><ul>${p.compatibility.map(n=>`<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}
        ${p.documentation?.length ? `<div class="technical-notes"><h4>Documentation</h4><ul>${p.documentation.filter(d=>SiteData.safe(d.url)).map(d=>`<li><a href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">${esc(d.label)} ↗</a></li>`).join('')}</ul></div>` : ''}
        ${SiteData.safe(p.video) ? `<a class="repo" href="${esc(p.video)}" target="_blank" rel="noopener noreferrer">Watch demonstration ↗</a>` : ''}
        ${p.facts?.length ? `<p class="facts">${p.facts.map(f => `<span>${esc(f)}</span>`).join('')}</p>` : ''}
        <div class="actions">${button(p)}</div>
        ${p.url ? `<a class="repo" href="${esc(p.url)}">View on GitHub ↗</a>` : ''}
        ${(p.assets?.length || SiteData.manualFiles(p).length > 1) ? `<a class="repo" href="downloads.html?platform=${esc(type)}&q=${encodeURIComponent(p.title)}">All release files ↗</a>` : ''}
        ${!p.sample?`<div class="project-support"><div class="project-support-icon" aria-hidden="true">♡</div><div><h4>Enjoy this project?</h4><p>Help fund future fixes, testing and development. Downloads always stay free.</p><a class="support-inline" href="#support" data-support-project="${esc(p.title)}" data-track="support_click" data-project="${esc(SiteTelemetry.key(p))}" data-placement="project">Support ${esc(p.title)} ↗</a></div></div>
        <div class="download-support-note" id="download-support-note" hidden><p>Thanks for checking out ${esc(p.title)}. If it helps, you can contribute — completely optional.</p><a href="#support" data-support-project="${esc(p.title)}" data-track="support_click" data-project="${esc(SiteTelemetry.key(p))}" data-placement="project_after_download">Help keep the next release moving ↗</a></div>
        <div class="project-share"><button type="button" id="share-project">Share this project ↗</button><span id="share-project-status" role="status"></span></div>`:''}</div>
      ${changelog(p)}`;
    const share=$('share-project');
    if(share&&p)share.onclick=()=>{const url=new URL('index.html',document.baseURI);url.hash=type+'/'+encodeURIComponent(p.title);SupportUI.share(url.href,p.title,$('share-project-status'),SiteTelemetry.key(p),'project');};
    const b = $('sample-get');
    if (b) b.onclick = () => { $('sample-note').textContent = 'This is a sample, so there’s no file yet.'; };
  }
  function finishClose(clearHash = true, restoreFocus = true) {
    const trigger = projectTrigger;
    open = null; projectTrigger = null;
    if (clearHash && hashPlatform() === type && hashProject()) history.replaceState(null, '', '#' + type);
    if (restoreFocus) (trigger?.isConnected ? trigger : $('type-' + type))?.focus();
  }
  function closeProject(clearHash = true, restoreFocus = true) {
    if (!open && !projectDialog.open) return;
    const trigger = projectTrigger;
    finishClose(clearHash, false);
    if (projectDialog.open) projectDialog.close();
    if (restoreFocus) (trigger?.isConnected ? trigger : $('type-' + type))?.focus();
  }
  $('project-close').onclick = () => closeProject();
  projectDialog.addEventListener('close', () => { if (!projectDialog.open && open) finishClose(); });
  projectDialog.addEventListener('click', e => {
    if (e.target === projectDialog) {
      const r = projectDialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeProject();
    }
    const support = e.target.closest?.('[data-support-project]');
    if (support && open) {
      SupportUI.setContext(open);
      // Let the normal support link and analytics listeners handle navigation.
      closeProject(false, false);
    }
  });
  function show(p, trigger = null) {
    if (!p) return;
    const newlyOpened = !projectDialog.open || open !== p;
    open = p;
    if (trigger) projectTrigger = trigger;
    if (p.repoName && !p.asked) {
      p.asked = p.loading = true;
      addReleases(p).catch(e => { p.releaseError = true; console.warn('No releases loaded:', e.message); }).finally(() => { p.loading = false; if (open === p) drawDetail(); });
    }
    drawDetail();
    if (!projectDialog.open) {
      projectDialog.showModal();
      $('project-close').focus();
    }
    if (newlyOpened && !p.sample) SiteTelemetry.record('project_view',SiteTelemetry.key(p),'project');
  }
  function card(p) {
    const file = SiteData.manualFiles(p)[0] || p.file;
    const label = p.sample ? 'Sample' : p.article ? 'Write-up' : p.meta || p.lang || (p.repoName ? 'GitHub project' : '');
    const image = SiteData.safe(p.image);
    const illustrated = !!(type === 'android' ? PORTRAIT[p.art] : ART[p.art]);
    return `<button class="project-card" type="button" aria-haspopup="dialog" aria-controls="project-dialog">
      <span class="project-card-top"><span class="project-mark${image || illustrated ? ' project-mark-art' : ''}" aria-hidden="true">${image ? `<img src="${esc(image)}" alt="" loading="lazy">` : illustrated ? picture(p) : icon(type)}</span>
      <span class="project-card-title">${esc(p.title)}</span><svg class="icon project-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></span>
      <span class="project-description">${esc(p.text || 'Explore project details and releases.')}</span>
      <span class="project-card-meta"><span>${esc(label)}</span>${file && !p.sample ? '<span class="project-download">↓ Download</span>' : ''}</span>
    </button>`;
  }
  function renderCards() {
    const all = inType(type), q = projectSearch.value.trim().toLowerCase();
    const list = all.filter(p => !q || [p.title,p.text,p.meta,p.lang,...(p.facts || [])].some(v=>String(v||'').toLowerCase().includes(q)));
    $('project-count').textContent = (q ? list.length + ' of ' + all.length : all.length) + ' ' + (all.length === 1 ? 'project' : 'projects');
    $('picker').innerHTML = list.length ? list.map(card).join('') : `<div class="catalog-empty">${q ? 'No matching projects. Try another search.' : 'No projects in this category yet.'}</div>`;
    document.querySelectorAll('#picker button').forEach((b, i) => { b.onclick = () => { history.replaceState(null, '', `#${type}/${encodeURIComponent(list[i].title)}`); show(list[i], b); }; });
  }
  projectSearch.oninput = renderCards;
  function choose(t) {
    if (open) closeProject(false, false);
    if (type !== t) projectSearch.value = '';
    type = t;
    $('projects').dataset.type = t;
    document.querySelectorAll('#types button').forEach(b => {
      const on = b.dataset.type === t;
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
      const count = inType(b.dataset.type).length;
      b.setAttribute('aria-label', TYPES[b.dataset.type].label + ', ' + count + (count === 1 ? ' project' : ' projects'));
      const label = b.querySelector?.('.type-count');
      if(label) label.textContent = count;
    });
    $('panel').setAttribute('aria-labelledby', `type-${t}`);
    renderCards();
    pluggedIn(t);
  }

  $('types').innerHTML = Object.entries(TYPES).map(([k, t]) => `<button type="button" role="tab" id="type-${k}" data-type="${k}" aria-controls="panel">${icon(k)}<span>${t.label}</span><span class="type-count">${inType(k).length}</span></button>`).join('');
  $('types').onclick = e => { const t = e.target.closest('button')?.dataset.type; if (t) { history.replaceState(null, '', `#${t}`); choose(t); } };
  $('types').onkeydown = e => {
    const keys = Object.keys(TYPES), step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const t = keys[(keys.indexOf(type) + step + keys.length) % keys.length];
    history.replaceState(null, '', `#${t}`); choose(t); $(`type-${t}`).focus();
  };
  // Deep links can select a platform and a specific project.
  const hashPlatform = () => SiteData.normalizePlatform(location.hash.slice(1).split('/')[0]);
  const hashProject = () => { try { return decodeURIComponent(location.hash.slice(1).split('/').slice(1).join('/')); } catch { return ''; } };
  const selectLinked = () => { const title=hashProject(); const p=inType(type).find(p=>p.title===title); if(p && p!==open)show(p); };
  const fromHash = () => { const t=hashPlatform(); if (Object.hasOwn(TYPES,t)) { choose(t); $('projects').scrollIntoView(); selectLinked(); } else if (open) closeProject(false, false); };
  addEventListener('hashchange', fromHash);

  document.querySelectorAll('.sockets a').forEach(a => a.insertAdjacentHTML('afterbegin', icon(a.hash.slice(1))));

  /* ---------- Profile ---------- */

  function profile(user) {
    const name = user?.name || SITE.displayName || SITE.name, gh = SITE.github;
    $('site-name').textContent = SITE.name;
    $('about-name').textContent = name;
    $('about-bio').textContent = user?.bio || SITE.bio;
    const face = $('avatar');
    face.textContent = name[0].toUpperCase();
    if (SiteData.safe(user?.avatar_url)) {
      const img = new Image();
      img.alt = ''; img.onload = () => face.replaceChildren(img); img.src = user.avatar_url;
    }
    const links = [...(gh ? [{ label: `github.com/${gh}`, url: `https://github.com/${encodeURIComponent(gh)}` }] : []), ...SITE.links];
    $('contact-links').innerHTML = links.map(l => `<li><a href="${esc(l.url)}">${esc(l.label)}</a></li>`).join('');
  }

  function merge(data) {
    projects = data.projects;
    SupportUI.useProjects(projects);
    profile(data.user);
    const was = open?.title;
    const requested = hashPlatform();
    const next = Object.hasOwn(TYPES, requested) ? requested : (inType(type).length ? type : Object.keys(TYPES).find(t=>inType(t).length) || 'pc');
    choose(next);
    const same = inType(next).find(p => p.title === was);
    if (same && open !== same) show(same);
    selectLinked();
  }
  profile();
  SupportUI.useProjects(projects);
  choose(Object.keys(TYPES).find(t => inType(t).length) || 'pc');
  if (SITE.github) SiteData.index().then(merge).catch(e => console.warn('Showing local projects:', e.message));

  $('email-list').hidden = !SITE.email;
  $('email').textContent = SITE.email;
  $('email').href = `mailto:${SITE.email}`;
  $('copy-email').onclick = async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(SITE.email); b.textContent = 'Email copied'; }
    catch { b.textContent = 'Select it to copy'; }
    setTimeout(() => { b.textContent = 'Copy email'; }, 1800);
  };

  /* ---------- Plugs and cables ---------- */

  const svg = $('cables'), still = matchMedia('(prefers-reduced-motion: reduce)'), stacked = matchMedia('(max-width: 860px)');
  const COLOURS = [['#8566ff', '#5c3ae0', '#b9a6ff'], ['#ffffff', '#c9c9d4', '#ffffff'], ['#35b4ff', '#0f82c9', '#93d8ff'], ['#52e0b0', '#1d9976', '#abffe4'], ['#ff6a4d', '#d3401f', '#ff9a85']];
  const CABLES = ['pc', 'chrome', 'ps2', 'psp', 'android'];
  const LIFT = [105, 150, 100, 145, 118], LEAN = [-8, 8, -7, 9, -6]; // how unplugged cables hang
  const DECK = 92; // height of the label strip, as in the CSS
  let W = 0, H = 0, S = 1, raf = 0, goTimer = 0, dragging = null;

  const metal = `<defs><linearGradient id="metal"><stop offset="0" stop-color="#7d7d9c"/><stop offset=".3" stop-color="#fff"/><stop offset=".55" stop-color="#c3c3d6"/><stop offset="1" stop-color="#5a5a7a"/></linearGradient></defs>`;
  // USB-C, seen from the side. Origin of a plug is the bottom edge of its moulded body
  const plugArt = ([c, dark, light]) => `<path d="M-19-6h38v32q0 10-10 10h-18q-10 0-10-10z" fill="url(#metal)"/>
    <path d="M-30-96q0-16 16-16h28q16 0 16 16v86q0 10-10 10h-40q-10 0-10-10z" fill="${c}"/>
    <path d="M14-112q16 0 16 16v86q0 10-10 10h-8v-112z" fill="${dark}"/><rect x="-22" y="-94" width="5" height="62" rx="2.5" fill="${light}"/>
    <path d="M-10-110h20l-3-34q-7-4-14 0z" fill="${dark}"/>`;
  const socketArt = ([c, dark]) => `<path d="M-42 2v-30q0-12 12-12h60q12 0 12 12v30z" fill="${c}"/><path d="M18-40h12q12 0 12 12v30h-24z" fill="${dark}"/><rect x="-22" y="-40" width="44" height="6" rx="3" fill="#0a0a0c"/>`;

  svg.innerHTML = metal + '<rect id="deck" fill="#17171a"/>'
    + COLOURS.map(c => `<path class="cord" fill="none" stroke="${c[1]}" stroke-width="14" stroke-linecap="round"/><path class="cord" fill="none" stroke="${c[0]}" stroke-width="8" stroke-linecap="round"/><path class="flow" fill="none" stroke="${c[2]}" stroke-width="2.5" stroke-linecap="round"/>`).join('')
    + COLOURS.map(c => `<g class="plug">${plugArt(c)}<rect x="-42" y="-150" width="84" height="190" fill="transparent"/></g>`).join('')
    + COLOURS.map(c => `<g class="socket" pointer-events="none">${socketArt(c)}</g>`).join('');
  const cords = [...svg.querySelectorAll('.cord')], flows = [...svg.querySelectorAll('.flow')], sockets = [...svg.querySelectorAll('.socket')], els = [...svg.querySelectorAll('.plug')];
  const plugs = COLOURS.map((_, i) => ({ i, x: 0, y: 0, vx: 0, vy: 0, bx: 0, by: 0, bvx: 0, bvy: 0, a: 0, in: CABLES[i] === type, drag: null, near: false }));

  const socket = i => ({ x: W * (i + .5) / CABLES.length, y: H - DECK });
  const seated = i => ({ x: socket(i).x, y: socket(i).y - 40 * S });
  const loose = i => ({ x: socket(i).x - LEAN[i] * S, y: socket(i).y - LIFT[i] * S });
  const goal = p => p.drag || (p.in ? seated(p.i) : loose(p.i));
  const tilt = p => p.in ? 0 : LEAN[p.i];

  function draw() {
    plugs.forEach(p => {
      sockets[p.i].classList.toggle('magnetic', p.near);
      sockets[p.i].classList.toggle('connected', p.in);
      if(flows[p.i]) flows[p.i].classList.toggle('flow-on', p.in && !p.drag);
      els[p.i].setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${p.a}) scale(${S})`);
      const r = p.a * Math.PI / 180, ux = Math.sin(r), uy = -Math.cos(r);
      const sx = p.x + ux * 142 * S, sy = p.y + uy * 142 * S;
      if (stacked.matches) { // phones: cables come in from the right, clear of the text
        const ex = W + 60, ey = 8 + p.i * 22, up = Math.max(30, sy - ey);
        const m = `M${sx} ${sy}C${sx + ux * up} ${sy - up} ${sx + 60 + p.bx} ${ey + p.by} ${ex} ${ey}`;
        cords[p.i * 2].setAttribute('d', m); cords[p.i * 2 + 1].setAttribute('d', m); if(flows[p.i])flows[p.i].setAttribute('d', m);
        return;
      }
      const top = -svg.getBoundingClientRect().top - scrollY - 40; // above the page's top edge
      const ax = W * (.10 + p.i * .215), k = Math.max(90, (sy - top) * .4);
      const d = `M${sx} ${sy}C${sx + ux * k} ${sy + uy * k} ${ax + p.bx} ${top + k + p.by} ${ax} ${top}`;
      cords[p.i * 2].setAttribute('d', d); cords[p.i * 2 + 1].setAttribute('d', d); if(flows[p.i])flows[p.i].setAttribute('d', d);
    });
  }
  function step() {
    let moving = false;
    plugs.forEach(p => {
      const g = goal(p), px = p.x, py = p.y;
      if (p.drag) { p.x = g.x; p.y = g.y; p.vx = p.vy = 0; }
      else {
        p.vx = (p.vx + (g.x - p.x) * .12) * .72; p.vy = (p.vy + (g.y - p.y) * .12) * .72;
        p.x += p.vx; p.y += p.vy;
      }
      p.a += ((p.drag ? 0 : tilt(p)) - p.a) * .2;
      // the slack in the cable lags behind the plug
      p.bvx = (p.bvx - p.bx * .05 - (p.x - px) * .5) * .92; p.bvy = (p.bvy - p.by * .05 - (p.y - py) * .3) * .92;
      p.bx += p.bvx; p.by += p.bvy;
      if (p.drag || Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.bvx) + Math.abs(p.bvy) > .05 || Math.abs(g.x - p.x) + Math.abs(g.y - p.y) > .3) moving = true;
    });
    draw();
    raf = moving ? requestAnimationFrame(step) : 0;
  }
  const settle = () => { plugs.forEach(p => { if (!p.drag) { Object.assign(p, goal(p)); p.a = tilt(p); p.vx = p.vy = p.bx = p.by = p.bvx = p.bvy = 0; } }); draw(); };
  const wake = () => { if (still.matches) settle(); else if (!raf) raf = requestAnimationFrame(step); };
  const go = i => {
    clearTimeout(goTimer);
    history.replaceState(null, '', `#${CABLES[i]}`);
    choose(CABLES[i]); // update project and one-cable state immediately
    goTimer = setTimeout(() => { $('projects').scrollIntoView(); }, still.matches ? 0 : 360);
  };
  pluggedIn = t => {
    plugs.forEach(p => { if (!p.drag) p.in = CABLES[p.i] === t; });
    document.querySelectorAll('.sockets a').forEach(a=>a.setAttribute('aria-current',a.hash.slice(1)===t?'true':'false'));
    wake();
  }; // one cable at a time

  function layout() {
    W = svg.clientWidth; H = svg.clientHeight; S = Math.min(.95, W / 590);
    const deck = $('deck');
    deck.setAttribute('x', -3000); deck.setAttribute('width', 6000); deck.setAttribute('y', H - DECK); deck.setAttribute('height', DECK + 2);
    sockets.forEach((s, i) => s.setAttribute('transform', `translate(${socket(i).x} ${socket(i).y}) scale(${S})`));
    settle();
  }
  const rigSize = new ResizeObserver(layout);
  rigSize.observe(svg);

  els.forEach((el, i) => {
    const p = plugs[i];
    let ox = 0, oy = 0;
    const at = e => { const b = svg.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    const radius = () => Math.max(34, 75*S);
    el.addEventListener('pointerdown', e => {
      if(dragging !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      clearTimeout(goTimer); dragging=e.pointerId;
      const m = at(e); ox = p.x - m.x; oy = p.y - m.y;
      p.drag = { x: p.x, y: p.y }; p.in = false; p.near=false;
      el.setPointerCapture(e.pointerId); wake();
    });
    el.addEventListener('pointermove', e => {
      if (!p.drag || dragging !== e.pointerId) return;
      const m=at(e), s=seated(i);
      const x=Math.max(24*S,Math.min(W-24*S,m.x+ox)), y=Math.max(10,Math.min(m.y+oy,s.y));
      const distance=Math.hypot(x-s.x,y-s.y);
      p.near=distance<radius();
      // Ease toward the matching socket only, like a magnetic connector.
      const attract=p.near ? .62*(1-distance/radius()) : 0;
      p.drag={x:x+(s.x-x)*attract,y:y+(s.y-y)*attract};p.rawDistance=distance;
      if(still.matches){Object.assign(p,p.drag);draw();} else wake();
    });
    const drop = (e,cancel=false) => {
      if(!p.drag || dragging!==e.pointerId)return;
      const near=!cancel && (p.rawDistance ?? Math.hypot(p.drag.x-seated(i).x,p.drag.y-seated(i).y))<radius();
      p.drag=null;p.near=false;p.rawDistance=undefined;dragging=null;
      if(near)go(i);else pluggedIn(type);
      wake();
    };
    el.addEventListener('pointerup', e=>drop(e));
    el.addEventListener('pointercancel', e=>drop(e,true));
    el.addEventListener('lostpointercapture', e=>drop(e,true));
  });
  fromHash();
  document.querySelectorAll('.sockets a').forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const i = +a.dataset.plug; pluggedIn(CABLES[i]); go(i);
  }));
}
