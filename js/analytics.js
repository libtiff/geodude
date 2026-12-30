/* Optional conversion events. Disabled by default. Custom collector or
   Umami (manual events only). Never send donation amounts or payment status. */
const SiteTelemetry = (() => {
  const events=new Set(['project_view','archive_view','download_click','store_click','support_click','provider_click','share_click','youtube_subscribe_click','youtube_video_play','youtube_watch_click','youtube_playlist_click']);
  const placements=new Set(['project','project_after_download','archive_file','archive_after_download','archive_project','header','archive_header','archive_end','archive_footer','support','paypal','coffee','monthly','updates','general','archive','youtube']);
  const viewed=new Set();
  const key=p=>String(p?.repoName||p?.title||p||'general').normalize('NFKD').toLowerCase().replace(/[^a-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,100)||'general';
  const blocked=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||navigator.doNotTrack==='yes';
  let umamiLoading=false,umamiFailed=false;
  const queued=[];
  function umamiSettings(){
    const settings=SITE.analytics?.umami;
    if(!settings?.scriptUrl||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(settings.websiteId||''))return null;
    try{const u=new URL(settings.scriptUrl);return u.protocol==='https:'&&!u.username&&!u.password?{url:u.href,id:settings.websiteId}:null;}catch{return null;}
  }
  function umamiSend(event,props){
    if(blocked())return;
    try{Promise.resolve(window.umami?.track(event,props)).catch(()=>{});}catch{}
  }
  function loadUmami(settings){
    if(umamiLoading||umamiFailed||blocked())return;
    umamiLoading=true;
    const script=document.createElement('script');
    script.src=settings.url;script.async=true;script.referrerPolicy='no-referrer';
    script.setAttribute('data-website-id',settings.id);
    script.setAttribute('data-auto-track','false');
    script.setAttribute('data-exclude-search','true');
    script.setAttribute('data-exclude-hash','true');
    script.setAttribute('data-do-not-track','true');
    script.onload=()=>{umamiLoading=false;umamiFailed=!window.umami?.track;for(const [event,props] of queued.splice(0))umamiSend(event,props);};
    script.onerror=()=>{umamiLoading=false;umamiFailed=true;queued.length=0;};
    document.head.appendChild(script);
  }
  const umami=SITE.analytics?.endpoint?null:umamiSettings();
  if(umami&&!blocked())loadUmami(umami);
  function record(event,project='general',placement='general'){
    const endpoint=SITE.analytics?.endpoint;
    if((!endpoint&&!umami)||!events.has(event)||!placements.has(placement)||blocked())return false;
    const projectKey=key(project);
    if(event==='project_view'&&viewed.has(projectKey))return false;
    if(!endpoint&&umami){
      if(umamiFailed)return false;
      if(event==='project_view')viewed.add(projectKey);
      const props={project:projectKey,placement};
      if(window.umami?.track)umamiSend(event,props);
      else if(queued.length<50){queued.push([event,props]);loadUmami(umami);}
      return true;
    }
    try{
      const url=new URL(endpoint,document.baseURI);
      if(!['https:','http:'].includes(url.protocol))return false;
      if(url.protocol==='http:'&&!['localhost','127.0.0.1'].includes(url.hostname))return false;
      if(event==='project_view')viewed.add(projectKey);
      const body=JSON.stringify({event,project:projectKey,placement});
      // Do not block or delay a click. No credentials or referrer are sent.
      fetch(url.href,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body,keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>{});
      return true;
    } catch {return false;}
  }
  let supportProject='general';
  function setSupportProject(p){supportProject=key(p)}
  document.addEventListener('click',e=>{
    const action=e.target.closest?.('[data-track]');
    if(!action||action.getAttribute('aria-disabled')==='true'||action.disabled)return;
    const {track,project,placement}=action.dataset;
    record(track,project||(track==='provider_click'?supportProject:'general'),placement||'general');
  });
  return {record,key,setSupportProject};
})();
