/* A file index, not a fictional app store. Manual files are immediately available;
   GitHub assets are scanned in bounded batches to avoid exhausting anonymous limits. */
(() => {
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const colors={all:'#cdc2ff',...Object.fromEntries(Object.entries(SiteData.platforms).map(([k,v])=>[k,v.color]))};
  const labels={all:'All platforms',...Object.fromEntries(Object.entries(SiteData.platforms).map(([k,v])=>[k,v.label]))};
  const params=new URLSearchParams(location.search);
  let filter=SiteData.normalizePlatform(params.get('platform'))||'all';
  let projects=SiteData.visible(SiteData.manual()).filter(p=>!p.sample), loadingIndex=!!SITE.github, online=false, partial=false, scanning=false, snapshotLabel='';
  const checks=new Map();const assets=new Map();const initiated=new Set();
  SiteTelemetry.record("archive_view","general","archive");
  const search=$('archive-search');search.value=params.get('q')||'';
  const color=p=>colors[filter==='all'?p.platform:filter]||colors.hacks;
  const repoKey=p=>p.repoName||'';
  const query=()=>search.value.trim().toLowerCase();
  const matchesPlatform=p=>filter==='all'||SiteData.inPlatform(p,filter);
  const matches=(p,f)=>[p.title,p.text,p.meta,...SiteData.projectTypes(p).map(k=>labels[k]),f?.name,f?.version,f?.url].filter(Boolean).join(' ').toLowerCase().includes(query());
  const allFiles=()=>projects.flatMap(p=> {
    const manual=SiteData.manualFiles(p);const github=assets.get(repoKey(p))||[];
    return [...manual,...github.filter(f=>!manual.some(m=>m.url===f.url))].map(f=>({p,f}));
  });
  const targets=()=>projects.filter(p=>p.repoName&&matchesPlatform(p)&&!checks.has(repoKey(p)));
  const href=v=>esc(SiteData.safe(v));
  function tag(p,extra=''){return `<div class="archive-tags"><i class="platform-dot"></i><span>${esc(SiteData.projectTypes(p).map(k=>labels[k]).join(' / ')||'Hacks')}</span>${extra?' · <span>'+esc(extra)+'</span>':''}</div>`}
  function supportLink(p,placement,text='Support project ♡'){
    return `<a class="archive-support-link" href="index.html?support=${encodeURIComponent(p.title)}#support" data-track="support_click" data-project="${esc(SiteTelemetry.key(p))}" data-placement="${placement}">${esc(text)}</a>`;
  }
  function row(p,f){
    const extension=(f.name||'').split('.').pop().toUpperCase().slice(0,5);
    const info=[f.name,f.size,f.date].filter(Boolean).join(' · ');
    const url=SiteData.safe(f.url);
    const key=SiteTelemetry.key(p)+'|'+url;
    return `<article class="archive-item" style="--project-color:${color(p)}"><div class="archive-file-icon" aria-hidden="true">${esc(f.kind==='store'?'WEB':extension||'FILE')}</div><div>${tag(p,[f.version,f.prerelease?'Pre-release':''].filter(Boolean).join(' · '))}<h3>${esc(p.title)}</h3><p>${esc(info)}</p>${SiteData.safe(f.notes)?`<a class="archive-notes" target="_blank" rel="noopener noreferrer" href="${href(f.notes)}">Release notes ↗</a>`:''}</div><div class="archive-actions archive-file-actions"><a class="get" href="${esc(url)}" data-download-key="${esc(key)}" data-track="${f.kind==='store'?'store_click':'download_click'}" data-project="${esc(SiteTelemetry.key(p))}" data-placement="archive_file" ${f.kind==='store'?'target="_blank" rel="noopener noreferrer"':'download'}>${esc(f.kind==='store'?(f.label||'Open store'):'Download — Free')} ${f.kind==='store'?'↗':'↓'}</a>${supportLink(p,'archive_file')}</div><div class="archive-after-download" ${initiated.has(key)?'':'hidden'}><p>Enjoy ${esc(p.title)}? Contributions are optional and help keep development going.</p>${supportLink(p,'archive_after_download','Help fund the next release ↗')}</div></article>`;
  }
  function projectRow(p){
    const state=checks.get(repoKey(p));
    const status=p.article?'Write-up':p.repoName?(state==='done'?(assets.get(repoKey(p))||[]).length?'Releases indexed':'No packaged releases':state==='checking'?'Checking releases':state==='failed'?'Release check unavailable':'Releases not checked'):(p.meta||(SiteData.manualFiles(p).length?'Local release':'No download published'));
    return `<article class="archive-item" style="--project-color:${color(p)}"><div class="archive-file-icon" aria-hidden="true">&lt;/&gt;</div><div>${tag(p,status)}<h3>${esc(p.title)}</h3><p>${esc(p.text||'Source repository on GitHub.')}</p></div><div class="archive-actions">${p.repoName&&state!=='done'?`<button class="outline-button" data-repo="${esc(p.repoName)}" ${scanning||state==='checking'?'disabled':''}>Check releases</button>`:''}${SiteData.safe(p.url)?`<a class="outline-button" href="${href(p.url)}" target="_blank" rel="noopener noreferrer">Source ↗</a>`:`<a class="outline-button" href="index.html#${esc(p.platform)}/${encodeURIComponent(p.title)}">Project details ↗</a>`}${supportLink(p,'archive_project')}</div></article>`;
  }
  function render(){
    const fs=allFiles().filter(({p,f})=>matchesPlatform(p)&&matches(p,f)),rs=projects.filter(p=>matchesPlatform(p)&&(matches(p)||fs.some(x=>x.p===p)));
    $('archive-files').innerHTML=fs.length?fs.map(({p,f})=>row(p,f)).join(''):`<p class="archive-empty">${scanning||loadingIndex?'Checking available files…':'No published files match this selection. Source and development projects are below.'}</p>`;
    $('archive-projects').innerHTML=rs.length?rs.map(projectRow).join(''):'<p class="archive-empty">No projects match this selection.</p>';
    $('archive-count').textContent=fs.length+' '+(fs.length===1?'file':'files')+' · '+rs.length+' '+(rs.length===1?'project':'projects');
    $('scan-releases').disabled=loadingIndex||scanning||!targets().length;
    $('scan-releases').textContent=scanning?'Checking releases…':targets().length?'Check more releases ('+targets().length+')':'No unchecked repositories';
    document.querySelectorAll('.archive-filter').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.platform===filter)));
  }
  function syncStatus(){
    const checked=[...checks.values()].filter(x=>x==='done').length,failed=[...checks.values()].filter(x=>x==='failed').length;
    $('archive-sync').textContent=loadingIndex?'Connecting to GitHub…':!online?'Local projects · GitHub unavailable':(partial?'Partial GitHub index':'GitHub · dev-tagged projects')+snapshotLabel+(scanning?' · checking release files':' · '+checked+' release checks')+(failed?' · '+failed+' unavailable':'');
  }
  async function check(p){
    const key=repoKey(p);checks.set(key,'checking');
    try{const result=await SiteData.releases(p);assets.set(key,result.assets);checks.set(key,'done');}
    catch{checks.set(key,'failed');}
  }
  async function scan(list=targets().slice(0,20)){
    if(scanning||!list.length)return;scanning=true;render();syncStatus();
    let i=0;
    async function worker(){while(i<list.length){await check(list[i++]);render();syncStatus();}}
    await Promise.all(Array.from({length:Math.min(3,list.length)},worker));
    scanning=false;render();syncStatus();
  }
  $('archive-filters').innerHTML=Object.entries(labels).map(([key,label])=>`<button type="button" class="archive-filter" style="--project-color:${colors[key]}" data-platform="${key}" aria-pressed="false"><i></i>${label}</button>`).join('');
  $('archive-filters').onclick=e=>{
    const button=e.target.closest('button[data-platform]');if(!button)return;filter=button.dataset.platform;render();if(online&&!scanning)scan();
  };
  search.oninput=render;
  $('scan-releases').onclick=()=>scan();
  $('archive-files').addEventListener('click',e=>{
    const button=e.target.closest('[data-download-key]');if(!button)return;
    initiated.add(button.dataset.downloadKey);
    const prompt=button.closest('.archive-item')?.querySelector('.archive-after-download');
    if(prompt)prompt.hidden=false;
  });
  $('archive-projects').onclick=e=>{const b=e.target.closest('button[data-repo]');if(!b)return;const p=projects.find(x=>repoKey(x)===b.dataset.repo);if(p)scan([p]);};
  render();syncStatus();
  SiteData.index().then(data=>{projects=SiteData.visible(data.projects).filter(p=>!p.sample);online=data.online;partial=data.partial;if(data.source==='snapshot'&&Number.isFinite(Date.parse(data.fetchedAt)))snapshotLabel=' · '+(data.stale?'cached ':'updated ')+new Date(data.fetchedAt).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});}).catch(()=>{}).finally(()=>{loadingIndex=false;render();syncStatus();if(online)scan();});
})();
