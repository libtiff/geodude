/** Generate the no-JavaScript Retro edition from existing public data.
 *  Uses the same catalog/filter/release code as Current; never contacts an API.
 */
import {readFile,mkdir,rm,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import path from 'node:path';
import vm from 'node:vm';

const root=fileURLToPath(new URL('../',import.meta.url));
const require=createRequire(import.meta.url);
const {config:youtube,ids}=require('../js/youtube-config.js');
const fakeBase='https://portfolio.invalid/site/index.html';
const readJSON=async file=>{try{return JSON.parse(await readFile(file,'utf8'));}catch{return null;}};
const isFresh=raw=>raw?.schema===1&&Number.isFinite(Date.parse(raw.fetchedAt))&&Date.now()-Date.parse(raw.fetchedAt)<=72*3600000&&Date.now()-Date.parse(raw.fetchedAt)>=-300000;
const tidy=(v,limit)=>Array.from(String(v??'')).slice(0,limit).join('').replace(/\s+/g,' ').trim();
const short=(v,n)=>{const a=tidy(v,n+1);return a.length>n?a.slice(0,n).trim()+'...':a;};
// ASCII pages and simple entities are friendlier to old character decoders.
function h(v){
  return String(v??'').replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/\u2026/g,'...').replace(/\s*\u2615\ufe0f?/g,'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])).replace(/[^\x00-\x7f]/gu,c=>'&#'+c.codePointAt(0)+';');
}
function href(v){
  if(typeof v!=='string'||!v.trim())return '';
  try{
    const u=new URL(v,fakeBase);
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return '';
    if(u.origin===new URL(fakeBase).origin&&u.pathname.startsWith('/site/'))return '../'+u.pathname.slice(6)+u.search+u.hash;
    if(u.origin===new URL(fakeBase).origin)return u.pathname+u.search+u.hash;
    return u.href;
  }catch{return '';}
}
const link=(v,label)=>{const u=href(v);return u?'<a href="'+h(u)+'">'+h(label)+'</a>':'';};
const local=(v,label)=>'<a href="'+h(v)+'">'+h(label)+'</a>';
const paragraphs=(label,items)=>Array.isArray(items)&&items.length?(label?'<h3>'+h(label)+'</h3>\n':'')+'<ul>'+items.slice(0,20).map(n=>'<li>'+h(short(n,1000))+'</li>').join('\n')+'</ul>\n':'';
function anchor(name){return '<a name="'+h(name)+'"></a>';}
function page(title,body,current='../index.html?edition=current'){
  return '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 3.2 Final//EN">\n<html>\n<head>\n<meta http-equiv="Content-Type" content="text/html; charset=US-ASCII">\n<title>'+h(title)+' - libtiff</title>\n</head>\n<body bgcolor="#101014" text="#eeeeee" link="#7acfff" vlink="#c4b8ff" alink="#ffd34e">\n'+
    '<p><b><font face="Arial, Helvetica" color="#ffffff">LIBTIFF</font></b> <font size="2" color="#b9b9c4">/ RETRO</font></p>\n<p>'+local('index.html','Home')+' | '+local('downloads.html','Downloads')+' | '+local(current,'Current edition')+'</p>\n<hr>\n'+
    body+'\n<hr>\n<p><font size="2" color="#b9b9c4">Retro edition - no scripts, fonts or images required.</font></p>\n<p>'+local('index.html','Home')+' | '+local(current,'Current edition')+'</p>\n</body>\n</html>\n';
}
function projectFilename(p){
  const identity=p.repoName?'repo:'+String(p.repoName).toLowerCase():'manual:'+String(p.platform)+':'+String(p.title);
  const slug=String(p.repoName||p.title||'project').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'project';
  const id=createHash('sha256').update(identity).digest('hex').slice(0,8);
  return 'p-'+slug+'-'+id+'.html';
}
async function loadCatalog(gh){
  const context=vm.createContext({
    URL,AbortSignal,URLSearchParams, console,
    document:{baseURI:fakeBase},location:{protocol:'https:'},
    sessionStorage:{getItem(){return null;},setItem(){}},
    fetch:async addr=>String(addr).includes('portfolio.invalid/site/data/github.json')&&gh?{ok:true,json:async()=>gh}:{ok:false,status:404}
  });
  vm.runInContext(await readFile(path.join(root,'js/projects.js'),'utf8')+'\n'+await readFile(path.join(root,'js/data.js'),'utf8'),context,{timeout:1000});
  const site=vm.runInContext('SITE',context), data=vm.runInContext('SiteData',context);
  let result;
  try{result=await data.index();}catch{result={projects:data.manual(),user:null,online:false};}
  const projects=data.visible(result.projects).filter(p=>!p.sample);
  return {site,data,result,projects};
}
function filesFor(data,p,release){
  const files=[...data.manualFiles(p),...(release?.assets||[])],seen=new Set();
  return files.filter(f=>{const url=href(f.url);if(!url||seen.has(url))return false;seen.add(url);return true;});
}
function fileList(files,limit=40){
  return '<ul>\n'+files.slice(0,limit).map(f=>'<li>'+link(f.url,f.kind==='store'?(f.label||'Open store'):(f.name||'Download'))+' <font size="2">('+h([f.version,f.size,f.prerelease?'Pre-release':''].filter(Boolean).join(' - ')||'Free')+')</font></li>').join('\n')+'\n</ul>';
}
function currentProject(p){
  return '../index.html?edition=current#'+encodeURIComponent(p.platform)+'/'+encodeURIComponent(p.title);
}
function formatDate(value){
  const date=new Date(value);
  return Number.isFinite(date.getTime())?date.toISOString().slice(0,10)+' UTC':'';
}

export async function buildRetro({destination=path.join(root,'retro'),snapshotDir=path.join(root,'.cache/public-data')}={}){
  const gh=await readJSON(path.join(snapshotDir,'github.json'));
  const yt=await readJSON(path.join(snapshotDir,'youtube.json'));
  const {site,data,result,projects}=await loadCatalog(isFresh(gh)?gh:null);
  const selector=ids.channel(youtube.channel),playlist=ids.playlist(youtube.playlist);
  const validYT=isFresh(yt)&&selector&&yt.channelRef===selector.value&&yt.playlist?.id===playlist&&ids.channelId.test(yt.channel?.id||'')&&Array.isArray(yt.videos);
  const entries=[],usedNames=new Set();
  for(const p of projects){
    let release=null;
    if(p.repoName){try{release=await data.releases(p);}catch{/* missing snapshot: keep public source link */}}
    const base=projectFilename(p); let file=base, suffix=2;
    while(usedNames.has(file)){file=base.replace(/\.html$/,'-'+suffix+'.html');suffix++;}
    usedNames.add(file);
    entries.push({p,file,files:filesFor(data,p,release),changes:release?.changelog?.length?release.changelog:p.changelog||[],checked:!!release});
  }
  await rm(destination,{recursive:true,force:true});
  await mkdir(destination,{recursive:true});
  const save=(file,title,body,current)=>writeFile(path.join(destination,file),page(title,body,current),'ascii');
  const categories=Object.entries(data.platforms).map(([id,v])=>({id,label:v.label,entries:entries.filter(e=>data.inPlatform(e.p,id))}));
  const categoryLinks=(downloads=false)=>'<ul>\n'+categories.map(c=>'<li>'+local(c.id+'.html'+(downloads?'#downloads':''),c.label)+' ('+(downloads?c.entries.reduce((n,e)=>n+e.files.length,0):c.entries.length)+')</li>').join('\n')+'\n</ul>';
  const totalFiles=entries.reduce((n,e)=>n+e.files.length,0);
  const github=site.github?'https://github.com/'+encodeURIComponent(site.github):'';
  const count=validYT&&Number.isSafeInteger(yt.channel.subscriberCount)&&yt.channel.subscriberCount>=0?yt.channel.subscriberCount.toLocaleString('en-GB'):'';
  const channel=selector?'https://www.youtube.com/'+selector.path:'';
  const videos=validYT?yt.videos.filter(v=>typeof v?.id==='string'&&ids.videoId.test(v.id)).slice(0,10):[];
  const state=result.source==='snapshot'?'GitHub data '+(result.stale?'cached from ':'updated ')+formatDate(result.fetchedAt)+'.':'Local projects only until GitHub data is refreshed.';
  let home='<h1>libtiff</h1>\n'+anchor('about')+'<p><b>'+h(result.user?.name||site.displayName||site.name)+'</b></p>\n<p>'+h(result.user?.bio||site.bio||'')+'</p>\n'+
    anchor('projects')+'<h2>Projects</h2>\n<p>'+entries.length+' projects / '+totalFiles+' available files</p>\n'+categoryLinks()+'<p>'+h(state)+'</p>\n'+
    anchor('videos')+'<h2>Project videos</h2>\n<p>'+h(validYT?yt.channel.title:selector?.value||'YouTube')+(count?' - '+h(count)+' subscribers':'')+'</p>\n<p>'+link(channel?channel+'?sub_confirmation=1':'','Subscribe on YouTube')+(playlist?' | '+link('https://www.youtube.com/playlist?list='+encodeURIComponent(playlist),'Project playlist'):'')+'</p>\n'+
    (videos.length?'<ul>'+videos.map(v=>'<li>'+link('https://www.youtube.com/watch?v='+encodeURIComponent(v.id)+'&list='+encodeURIComponent(playlist),short(v.title,160)||'Project video')+'</li>').join('\n')+'</ul>\n':'')+
    (validYT?'<p><font size="2">Video data '+(yt.stale?'cached from ':'updated ')+h(formatDate(yt.fetchedAt))+'.</font></p>\n':'')+
    anchor('support')+'<h2>Support development</h2>\n<p>All downloads are free. If my work helps you, a voluntary contribution is appreciated.</p><p>'+[link(site.support?.paypal,'PayPal'),link(site.support?.coffee,'Buy Me a Coffee'),link(site.support?.monthlyUrl,site.support?.monthlyLabel||'Monthly support')].filter(Boolean).join(' | ')+'</p>\n<p><font size="2">External payment and video sites may require a newer browser.</font></p>\n'+
    anchor('contact')+'<h2>Contact</h2>\n<p>'+link(github,'GitHub')+(site.email?' | <a href="mailto:'+h(site.email)+'">'+h(site.email)+'</a>':'')+'</p>';
  await save('index.html','Retro edition',home);
  await save('downloads.html','Downloads','<h1>Downloads</h1>\n<p>Free release files by platform. Select a platform to find the available packages.</p>\n'+categoryLinks(true)+'<p>'+h(state)+'</p>\n<p>'+local('index.html#support','Support free development')+'</p>','../downloads.html?edition=current');
  for(const cat of categories){
    let body='<h1>'+h(cat.label)+'</h1>\n<p>'+cat.entries.length+' project'+(cat.entries.length===1?'':'s')+'</p>\n'+
      (cat.entries.length?'<ul>\n'+cat.entries.map(e=>'<li>'+local(e.file,e.p.title)+(e.p.text?'<br><font size="2" color="#b9b9c4">'+h(short(e.p.text,155))+'</font>':'')+'</li>').join('\n')+'\n</ul>':'<p>No projects listed yet.</p>')+
      anchor('downloads')+'<h2>Downloads</h2>\n';
    const available=cat.entries.filter(e=>e.files.length);
    // Keep platform pages compact; each detail page holds direct file links.
    body+=available.length?'<ul>'+available.map(e=>'<li>'+local(e.file+'#downloads',e.p.title)+' ('+e.files.length+' file'+(e.files.length===1?'':'s')+')</li>').join('\n')+'</ul>':'<p>No published files in the current index.</p>';
    body+='<p>'+local('downloads.html','All downloads')+' | '+local('index.html#projects','All platforms')+'</p>';
    await save(cat.id+'.html',cat.label,body,'../index.html?edition=current#'+encodeURIComponent(cat.id));
  }
  for(const e of entries){
    const p=e.p;
    let body='<h1>'+h(p.title)+'</h1>\n<p>'+data.projectTypes(p).map(k=>local(k+'.html',data.platforms[k]?.label||k)).join(' | ')+'</p>\n'+
      (p.meta?'<p><b>'+h(p.meta)+'</b></p>':'')+(p.text?'<p>'+h(short(p.text,3000))+'</p>':'')+
      paragraphs('Notes',p.notes)+paragraphs('Compatibility',p.compatibility);
    const docs=(p.documentation||[]).map(d=>link(d.url,d.label)).filter(Boolean);
    if(docs.length)body+='<h3>Documentation</h3><ul>'+docs.map(d=>'<li>'+d+'</li>').join('\n')+'</ul>';
    if(p.video&&href(p.video))body+='<p>'+link(p.video,'Watch demonstration')+'</p>';
    if(!p.article){
      body+=anchor('downloads')+'<h2>Downloads</h2>\n'+(e.files.length?fileList(e.files):'<p>'+(p.repoName&&!e.checked?'Release data unavailable. Check the source repository.':'No published download yet.')+'</p>');
      if(e.files.length>40)body+='<p>Showing 40 files. More releases may be available in the source repository.</p>';
    }
    if(p.url)body+='<p>'+link(p.url,'Source on GitHub')+'</p>';
    if(e.changes.length)body+='<h2>Recent changelog</h2>\n'+e.changes.slice(0,5).map(c=>'<p><b>'+h(c.version)+'</b> '+h(c.date||'')+'</p>'+paragraphs('',(c.changes||[]).slice(0,8))).join('\n');
    body+='<p>'+local('index.html#support','Support this work')+' | '+local(p.platform+'.html','Back to projects')+'</p>';
    await save(e.file,p.title,body,currentProject(p));
  }
  console.log('Retro edition: '+entries.length+' projects, '+totalFiles+' files, '+(entries.length+categories.length+2)+' static pages.');
  return {projects:entries.length,files:totalFiles};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await buildRetro();
