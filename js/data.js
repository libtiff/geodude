/* Shared project index. No credentials; GitHub stays optional. */
const SiteData = (() => {
  // One catalog of supported topics, display labels, accents and file types.
  // Repository categories are explicit; never infer them from title/description.
  const platforms = {
    pc: {label:'Windows', topics:['windows'], color:'#8566ff', files:/\.(exe|msi|msix|msixbundle|appx|appxbundle|zip|7z)$/i},
    chrome: {label:'Chrome', topics:['chrome','chrome-extension'], color:'#ffffff', files:/\.(crx|zip)$/i},
    ps2: {label:'PS2', topics:['ps2'], color:'#35b4ff', files:/\.(elf|iso|zip|7z)$/i},
    psp: {label:'PSP', topics:['psp'], color:'#52e0b0', files:/\.(pbp|prx|zip|7z)$/i},
    android: {label:'Android', topics:['android'], color:'#ff6a4d', files:/\.(apk|aab|zip)$/i},
    ha: {label:'Home Assistant', topics:['ha','home-assistant','homeassistant'], color:'#5bd8e8', files:/\.(zip|tar|tar\.gz|tgz|ya?ml)$/i},
    hacks: {label:'Hacks', topics:['hacks'], color:'#cdc2ff', files:/./},
    synology: {label:'Synology', topics:['synology'], color:'#f3c75e', files:/\.(spk|zip|tar|tar\.gz|tgz)$/i},
    scripts: {label:'Scripts', topics:['scripts'], color:'#f59ad2', files:/\.(sh|bash|ps1|bat|cmd|py|js|lua|zip|tar\.gz|tgz|7z)$/i},
  };
  const normalizePlatform = value => {
    const key=String(value||'').toLowerCase();
    return Object.hasOwn(platforms,key)?key:Object.keys(platforms).find(k=>platforms[k].topics.includes(key))||'';
  };
  const projectTypes = p => Array.isArray(p?.categories)&&p.categories.length?p.categories:[p?.platform].filter(k=>Object.hasOwn(platforms,k));
  const inPlatform = (p,k) => projectTypes(p).includes(k);
  const topicSet = r => new Set(Array.isArray(r.topics)?r.topics.filter(t=>typeof t==='string').map(t=>t.toLowerCase()):[]);
  const categoriesOf = r => {
    const topics=topicSet(r);
    return topics.has('dev')?Object.keys(platforms).filter(k=>platforms[k].topics.some(t=>topics.has(t))):[];
  };
  const day = d => d && Number.isFinite(Date.parse(d)) ? new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : '';
  const size = n => !Number.isFinite(n) ? '' : n >= 1e6 ? (n/1e6).toFixed(1)+' MB' : Math.max(1,Math.round(n/1e3))+' KB';
  const safe = v => {
    if(typeof v!=='string'||!v.trim())return '';
    try {const u=new URL(v, document.baseURI);return ['http:','https:'].includes(u.protocol) || (u.protocol==='file:' && location.protocol==='file:') ? v : '';}catch{return ''}
  };
  const memo = new Map(), me=encodeURIComponent(SITE.github);
  async function github(path){
    if(memo.has(path))return memo.get(path);
    const task=(async()=>{
      const key='libtiff:v3:'+path;
      try{const item=JSON.parse(sessionStorage.getItem(key));if(item&&Date.now()-item.time<10*60*1000)return item.data}catch{}
      const r=await fetch('https://api.github.com/'+path,{headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(10000)});
      if(!r.ok)throw Error('GitHub returned '+r.status);
      const data=await r.json();
      try{sessionStorage.setItem(key,JSON.stringify({time:Date.now(),data}))}catch{}
      return data;
    })();
    memo.set(path,task);
    try{return await task}catch(e){memo.delete(path);throw e}
  }
  // Independently authored local projects remain. Repo-linked manual metadata
  // is only published after that repository passes the same topic gate.
  const manual = () => PROJECTS.filter(p=>!p.repo&&!p.repoName).map(p=>({...p,platform:normalizePlatform(p.platform)||'hacks'}));
  function visible(projects){
    const real=projects.filter(p=>!p.sample);
    return projects.filter(p=>!p.sample||(SITE.showSamples&&!real.some(r=>inPlatform(r,p.platform))));
  }
  // The runner and the browser apply exactly the same public/topic gate.
  function eligibleRepositories(raw){
    const hidden=new Set([...(SITE.hideRepos||[]),SITE.github,SITE.github+'.github.io'].map(n=>n.toLowerCase()));
    const seen=new Set(), repos=[];
    for(const r of raw){
      if(!r||typeof r.name!=='string'||r.fork||r.archived||r.private||String(r.owner?.login||'').toLowerCase()!==SITE.github.toLowerCase())continue;
      const name=r.name.toLowerCase(), categories=categoriesOf(r);
      if(hidden.has(name)||seen.has(name)||!categories.length)continue;
      seen.add(name);
      repos.push({r,categories});
    }
    return repos;
  }
  let snapshotTask;
  function snapshot(){
    if(!SITE.github || !SITE.githubSnapshot || location.protocol==='file:')return Promise.resolve(null);
    if(!snapshotTask)snapshotTask=(async()=>{
      try{
        const r=await fetch(new URL(SITE.githubSnapshot, document.baseURI).href,{signal:AbortSignal.timeout(4500),credentials:'omit',cache:'no-cache'});
        if(!r.ok)return null;
        const data=await r.json(), age=Date.now()-Date.parse(data.fetchedAt);
        if(data.schema!==1||String(data.github).toLowerCase()!==SITE.github.toLowerCase()||!Array.isArray(data.repos)||!data.releases||!Number.isFinite(age)||age < -300000||age > 72*3600000)return null;
        return data;
      }catch{return null;}
    })();
    return snapshotTask;
  }
  async function index(){
    if(!SITE.github)return {projects:manual(),user:null,languages:[],online:false,partial:false};
    const cached=await snapshot();
    const userTask=cached?Promise.resolve(cached.user):github('users/'+me).catch(()=>null);
    const raw=cached?[...cached.repos]:[];let partial=!!cached?.partial;
    // Search only the user's public dev-tagged repositories, not /users/:name/repos.
    // A single search avoids making a separate quota-limited request per category.
    const q=encodeURIComponent('user:'+SITE.github+' topic:dev is:public archived:false');
    for(let page=1;!cached&&page<=10;page++){
      try{
        const batch=await github('search/repositories?q='+q+'&sort=updated&order=desc&per_page=100&page='+page);
        if(!Array.isArray(batch.items))throw Error('Unexpected repository search response');
        raw.push(...batch.items);
        partial=partial||batch.incomplete_results===true;
        if(batch.items.length<100||Number.isFinite(batch.total_count)&&raw.length>=batch.total_count)break;
        if(page===10)partial=true;
      }catch(e){if(!raw.length){await userTask;throw e;}partial=true;break;}
    }
    const repos=eligibleRepositories(raw);
    const byName=new Map(repos.map(entry=>[entry.r.name.toLowerCase(),entry]));
    const used=new Set();
    const fromRepo=({r,categories})=>({platform:categories[0],categories,repoName:r.name,url:safe(r.html_url),lang:r.language,facts:[r.language,r.stargazers_count? r.stargazers_count+' '+(r.stargazers_count===1?'star':'stars'):'',day(r.pushed_at)?'Updated '+day(r.pushed_at):''].filter(Boolean)});
    const local=[];
    for(const p of PROJECTS){
      const linked=String(p.repo||p.repoName||'').toLowerCase();
      // Explicit repo links are strict; an exact title match also merges a local
      // standalone project's existing details with an eligible repo (no duplicates).
      const matchName=linked||(!p.sample&&!p.article?String(p.title).toLowerCase():'');
      const entry=byName.get(matchName);
      if(entry){
        if(used.has(matchName))continue;
        used.add(matchName);
        local.push({...p,...fromRepo(entry),sample:false,text:entry.r.description||p.text});
      }else if(!linked)local.push({...p,platform:normalizePlatform(p.platform)||'hacks'});
    }
    const combined=[...local,...repos.filter(({r})=>!used.has(r.name.toLowerCase())).map(entry=>({title:entry.r.name,text:entry.r.description,...fromRepo(entry)}))];
    const count={};repos.forEach(({r})=>{if(r.language)count[r.language]=(count[r.language]||0)+1});
    return {projects:combined,user:await userTask,languages:Object.keys(count).sort((a,b)=>count[b]-count[a]).slice(0,8),online:true,partial,source:cached?'snapshot':'live',fetchedAt:cached?.fetchedAt,stale:!!cached?.stale};
  }
  const plain=md=>(md||'').replace(/<!--[\s\S]*?-->/g,'').split(/\r?\n/).map(l=>l.replace(/^\s*(#+|[-*+]|\d+\.|>)\s+/,'').replace(/!?\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/[*\x60]/g,'').trim()).filter(Boolean);
  function manualFiles(p){
    if(p.sample||p.article)return [];
    const items=[...(p.download?[{url:p.download,label:p.downloadLabel||'Download',version:p.changelog?.[0]?.version,date:p.changelog?.[0]?.date,kind:p.downloadKind||'file'}]:[]),...(p.downloads||[])];
    return items.filter(f=>safe(f.url)).map(f=>({...f,url:safe(f.url),name:f.name||f.url.split('/').pop()?.split('?')[0]||'Download',label:f.label||(f.kind==='store'?'Open store':'Download')}));
  }
  async function releases(p){
    if(!p.repoName)return {assets:[],changelog:[]};
    const cached=await snapshot(), repoKey=p.repoName.toLowerCase();
    const result=cached&&Object.hasOwn(cached.releases,repoKey)&&Array.isArray(cached.releases[repoKey])?cached.releases[repoKey]:await github('repos/'+me+'/'+encodeURIComponent(p.repoName)+'/releases?per_page=20');
    if(!Array.isArray(result))throw Error('Unexpected release response');
    const list=result.filter(r=>!r.draft).sort((a,b)=>String(b.published_at||'').localeCompare(String(a.published_at||'')));
    const assets=list.flatMap(r=>(r.assets||[]).filter(a=>safe(a.browser_download_url)).map(a=>({url:a.browser_download_url,name:a.name,version:r.tag_name,date:day(r.published_at),size:size(a.size),notes:safe(r.html_url),detail:(r.tag_name||'')+' · '+size(a.size),compatible:projectTypes(p).some(k=>platforms[k].files.test(a.name)),kind:'file',label:'Download',prerelease:r.prerelease})));
    const changelog=list.map(r=>({version:r.name||r.tag_name,date:day(r.published_at),changes:plain(r.body)}));
    return {assets,changelog};
  }
  return {platforms,normalizePlatform,projectTypes,inPlatform,manual,visible,index,releases,manualFiles,safe,eligibleRepositories};
})();
