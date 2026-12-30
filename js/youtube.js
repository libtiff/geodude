/* Playlist-only gallery. No API credentials, no autoplay before a click. */
(() => {
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const cfg=YouTubeConfig, ids=YouTubeIdentifiers;
  const selector=ids.channel(cfg.channel), playlist=ids.playlist(cfg.playlist);
  const subscribe=$('yt-subscribe'), playlistLink=$('yt-playlist-link'), grid=$('yt-grid'), dialog=$('yt-dialog'), status=$('yt-status');
  const carousel=$('yt-carousel'), prev=$('yt-prev'), next=$('yt-next');
  let data=null, videos=[], loading=false, lastFocus=null;
  const channelUrl=path=>'https://www.youtube.com/'+path;
  const watchUrl=id=>'https://www.youtube.com/watch?v='+encodeURIComponent(id)+(playlist?'&list='+encodeURIComponent(playlist):'');
  function setChannel(path){
    subscribe.href=channelUrl(path)+'?sub_confirmation=1';
    subscribe.hidden=false;
  }
  if(selector){
    setChannel(selector.path);
    if(selector.filter==='forHandle')$('yt-title').textContent=selector.value;
  }
  if(playlist){
    playlistLink.href='https://www.youtube.com/playlist?list='+encodeURIComponent(playlist);
    playlistLink.dataset.track='youtube_playlist_click';playlistLink.dataset.project='youtube';playlistLink.dataset.placement='youtube';
    playlistLink.hidden=false;
  }
  function dateTime(v){
    const t=Date.parse(v);return Number.isFinite(t)?new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
  }
  function duration(d){
    const r=String(d||'').match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
    if(!r)return '';
    const h=Number(r[1]||0),m=Number(r[2]||0),s=Number(r[3]||0);
    if(!h&&!m&&!s)return '';
    return h?h+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'):m+':'+String(s).padStart(2,'0');
  }
  function valid(raw){
    if(!raw||raw.schema!==1||!raw.channel||!selector||!ids.channelId.test(raw.channel.id))return false;
    if(selector.filter==='id'?raw.channel.id!==selector.value:raw.channelRef!==selector.value)return false;
    const age=Date.now()-Date.parse(raw.fetchedAt);
    const maxAge=Math.max(1,Math.min(72,Number(cfg.maxAgeHours)||72))*3600000;
    if(!Number.isFinite(age)||age< -300000||age>maxAge)return false;
    // A changed playlist must never display somebody else's cached gallery.
    if(playlist&&raw.playlist?.id!==playlist)return false;
    return Array.isArray(raw.videos);
  }
  function card(v){
    const id=v.id,title=String(v.title||'Project video');
    const thumb=ids.image(v.thumbnail)||'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';
    const art=`<span class="youtube-thumb"><img src="${esc(thumb)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false"><span class="youtube-play" aria-hidden="true">▶</span>${duration(v.duration)?`<span class="youtube-duration">${esc(duration(v.duration))}</span>`:''}</span>`;
    return `<article class="youtube-video">${v.embeddable===true?`<button type="button" class="youtube-card-action" title="${esc(title)}" data-video="${id}" data-track="youtube_video_play" data-project="youtube" data-placement="youtube" aria-label="Play ${esc(title)}">${art}</button>`:`<a class="youtube-card-action" title="${esc(title)}" href="${watchUrl(id)}" target="_blank" rel="noopener noreferrer" data-track="youtube_watch_click" data-project="youtube" data-placement="youtube" aria-label="Watch ${esc(title)} on YouTube">${art}</a>`}</article>`;
  }
  function updateControls(){
    const offset=Math.max(0,Number(grid.scrollLeft)||0);
    const max=Math.max(0,(Number(grid.scrollWidth)||0)-(Number(grid.clientWidth)||0));
    // Keep controls out of the empty/single-video view. When every card fits,
    // arrows remain disabled, and swipe still works on a narrower viewport.
    prev.disabled=videos.length<2||offset<=1;
    next.disabled=videos.length<2||offset>=max-1;
  }
  function move(direction){
    if((direction<0&&prev.disabled)||(direction>0&&next.disabled))return;
    const cards=grid.querySelectorAll('.youtube-video');
    if(!cards.length)return;
    const first=cards[0].getBoundingClientRect(), second=cards[1]?.getBoundingClientRect();
    const step=(second&&Math.abs(second.left-first.left))||first.width||Math.max(90,grid.clientWidth/3);
    const max=Math.max(0,grid.scrollWidth-grid.clientWidth);
    const target=Math.max(0,Math.min(max,grid.scrollLeft+direction*step));
    const behavior=matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
    if(typeof grid.scrollTo==="function")grid.scrollTo({left:target,behavior});
    else grid.scrollLeft=target;
    updateControls();
  }
  function renderGallery(){
    const previousOffset=Number(grid.scrollLeft)||0;
    grid.innerHTML=videos.map(card).join('');
    const hasNav=videos.length>1;
    prev.hidden=next.hidden=!hasNav;
    carousel.classList.toggle('has-nav',hasNav);
    carousel.hidden=!videos.length;
    playlistLink.hidden=videos.length>0||!playlist;
    grid.tabIndex=hasNav?0:-1;
    grid.scrollLeft=videos.length?previousOffset:0;
    updateControls();
  }
  prev.onclick=()=>move(-1);
  next.onclick=()=>move(1);
  grid.addEventListener('scroll',updateControls,{passive:true});
  grid.addEventListener('keydown',e=>{
    if(e.target!==grid)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();move(e.key==='ArrowLeft'?-1:1);
    }
  });
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(updateControls).observe(grid);
  else window.addEventListener('resize',updateControls);
  function render(raw,source){
    data=raw;
    setChannel('channel/'+raw.channel.id);
    $('yt-title').textContent=raw.channel.title||'YouTube';
    const n=raw.channel.subscriberCount;
    $('yt-count').textContent=Number.isSafeInteger(n)&&n>=0?n.toLocaleString('en-GB'):'—';
    const avatar=ids.image(raw.channel.avatar);
    if(avatar){const img=document.createElement('img');img.src=avatar;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';$('yt-avatar').replaceChildren(img);}
    const seen=new Set();
    videos=playlist?raw.videos.filter(v=>v&&ids.videoId.test(v.id)&&!seen.has(v.id)&&seen.add(v.id)):[];
    renderGallery();
    const update=dateTime(raw.fetchedAt);
    const mode=raw.stale?'Cached YouTube data (refresh unavailable)':source==='snapshot'?'YouTube data (scheduled refresh)':'YouTube data';
    const videoMessage=raw.videoStatus==='unavailable'?' · playlist unavailable':!playlist?' · playlist not connected yet':'';
    status.textContent=mode+' · updated '+update+videoMessage+(n===null?' · subscriber count unavailable':'');
  }
  async function load(){
    if(loading||!selector)return;
    loading=true;
    if(!data)status.textContent='Checking YouTube channel and project playlist…';
    const candidates=[...(cfg.endpoint?[[cfg.endpoint,'live']]:[]),...(cfg.snapshot?[[cfg.snapshot,'snapshot']]:[])];
    try{
      for(const [url,source] of candidates){
        try{
          const target=new URL(url,document.baseURI);
          if(!['https:','http:'].includes(target.protocol))continue;
          if(source==='live'&&target.protocol!=='https:'&&!['127.0.0.1','localhost'].includes(target.hostname))continue;
          const response=await fetch(target.href,{signal:AbortSignal.timeout(15000),credentials:'omit'});
          if(!response.ok)continue;
          const raw=await response.json();
          if(!valid(raw))continue;
          render(raw,source);return;
        }catch{}
      }
      if(data&&valid(data)){status.textContent='Refresh unavailable · showing data from '+dateTime(data.fetchedAt);return;}
      data=null;videos=[];$('yt-count').textContent='—';renderGallery();
      status.textContent='YouTube data unavailable. Channel and playlist links remain available.';
    }finally{loading=false;}
  }
  function closePlayer(){
    $('yt-player').replaceChildren();
    if(lastFocus?.isConnected)lastFocus.focus();
    lastFocus=null;
  }
  grid.addEventListener('click',e=>{
    const button=e.target.closest('[data-video]');if(!button)return;
    const v=videos.find(v=>v.id===button.dataset.video);if(!v)return;
    if(typeof dialog.showModal!=='function'){window.open(watchUrl(v.id),'_blank','noopener,noreferrer');return;}
    lastFocus=button;
    $('yt-dialog-title').textContent=v.title||'Project video';
    const watch=$('yt-watch');watch.href=watchUrl(v.id);watch.dataset.track='youtube_watch_click';watch.dataset.project='youtube';watch.dataset.placement='youtube';
    const iframe=document.createElement('iframe');
    iframe.title=v.title||'YouTube project video';iframe.src='https://www.youtube-nocookie.com/embed/'+v.id+'?autoplay=1&rel=0';
    iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';
    $('yt-player').replaceChildren(iframe);dialog.showModal();
  });
  $('yt-close').onclick=()=>dialog.close();dialog.addEventListener('close',closePlayer);
  if(!selector){
    renderGallery();status.textContent='Channel not connected';
  }else if(cfg.playlist&&!playlist){
    renderGallery();status.textContent='Playlist configuration invalid';
  }else{
    load();
    if(cfg.endpoint||cfg.snapshot)setInterval(()=>{if(!document.hidden&&!dialog.open)load()},Math.max(5,Math.min(60,Number(cfg.refreshMinutes)||10))*60000);
  }
})();
