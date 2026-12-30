/**
 * Generate public-only snapshots for the static portfolio.
 * Runs on GitHub Actions (or Node 22 locally), never in visitors' browsers.
 * Credentials are read from the environment, never printed or written.
 */
import {readFile, writeFile, mkdir, rename, rm} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import path from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const require=createRequire(import.meta.url);
const {config:youtube,ids}=require('../js/youtube-config.js');
const context=vm.createContext({});
const projectCode=await readFile(path.join(root,'js/projects.js'),'utf8');
const dataCode=await readFile(path.join(root,'js/data.js'),'utf8');
vm.runInContext(projectCode+'\n'+dataCode,context,{timeout:1000});
const site=vm.runInContext('SITE',context);
const filterRepos=vm.runInContext('SiteData.eligibleRepositories',context);
const timestamp=()=>new Date().toISOString();
const str=(v,max=240)=>typeof v==='string'?Array.from(v).slice(0,max).join(''):'';
const repoName=/^[a-zA-Z0-9_.-]{1,100}$/;
const repoOwner=/^[a-zA-Z0-9-]{1,39}$/;

function githubUrl(value, owner, repo, suffix) {
  try {
    const u=new URL(value);
    const prefix='/'+owner.toLowerCase()+'/'+repo.toLowerCase()+suffix;
    return u.protocol==='https:'&&u.hostname==='github.com'&&!u.username&&!u.password&&u.pathname.toLowerCase().startsWith(prefix)?u.href:'';
  }catch{return '';}
}
export function createApi(fetcher=fetch,{githubToken=process.env.GH_TOKEN,youtubeKey=process.env.YOUTUBE_API_KEY}={}) {
  async function get(url,headers) {
    // Do not follow redirects with credentials; errors never include URLs or bodies.
    let response;
    try{response=await fetcher(url,{headers,signal:AbortSignal.timeout(20000),redirect:'error'});}
    catch{throw Error('Network request failed');}
    if(!response.ok)throw Error('API HTTP '+response.status);
    try{return await response.json();}catch{throw Error('Invalid API response');}
  }
  return {
    github:async (pathname,params={})=>{
      const u=new URL('https://api.github.com/'+pathname);
      for(const [k,v] of Object.entries(params))u.searchParams.set(k,String(v));
      const headers={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'libtiff-static-portfolio'};
      const token=githubToken?.trim();
      if(token)headers.Authorization='Bearer '+token;
      return get(u,headers);
    },
    youtube:async(resource,params)=>{
      if(!['channels','playlists','playlistItems','videos'].includes(resource))throw Error('Unsupported YouTube resource');
      const key=youtubeKey?.trim();
      if(!key)throw Error('YOUTUBE_API_KEY not configured');
      const u=new URL('https://www.googleapis.com/youtube/v3/'+resource);
      for(const [k,v] of Object.entries(params))u.searchParams.set(k,String(v));
      // Header is supported by Google API keys; no key in the URL or output.
      const result=await get(u,{Accept:'application/json','X-Goog-Api-Key':key});
      if(!Array.isArray(result.items))throw Error('Invalid YouTube response');
      return result;
    },
  };
}

export async function fetchGitHubSnapshot(get,config=site){
  const owner=String(config.github||'');
  if(!repoOwner.test(owner))throw Error('GitHub username not configured or invalid');
  // Keep the profile fetch independent of the repo search.
  const profile=get('users/'+encodeURIComponent(owner)).then(u=>({
    name:str(u.name),bio:str(u.bio,1000),avatar_url:typeof u.avatar_url==='string'&&/^https:\/\/avatars\.githubusercontent\.com\//.test(u.avatar_url)?u.avatar_url:''
  })).catch(()=>null);
  const raw=[];let partial=false;
  for(let page=1; page<=10;page++){
    const response=await get('search/repositories',{q:'user:'+owner+' topic:dev is:public archived:false',sort:'updated',order:'desc',per_page:100,page});
    if(!Array.isArray(response.items))throw Error('Invalid GitHub search response');
    raw.push(...response.items);
    partial ||= response.incomplete_results===true;
    if(response.items.length<100 || (Number.isFinite(response.total_count)&&raw.length>=response.total_count))break;
    if(page===10)partial=true;
  }
  // Same filter as the frontend, plus strict public flags for authenticated API data.
  const entries=filterRepos(raw.filter(r=>r?.private===false&&(!r.visibility||r.visibility==='public')&&repoName.test(r.name||'')));
  const repos=entries.map(({r})=>({
    name:r.name, description:str(r.description,1500), topics:r.topics.filter(t=>typeof t==='string'),
    owner:{login:owner}, fork:false, archived:false, private:false, visibility:'public',
    html_url:'https://github.com/'+encodeURIComponent(owner)+'/'+encodeURIComponent(r.name),
    language:str(r.language,100)||null,stargazers_count:Number.isSafeInteger(r.stargazers_count)&&r.stargazers_count>=0?r.stargazers_count:0,
    pushed_at:str(r.pushed_at,40)
  }));
  const releases=Object.create(null); let next=0, failed=0;
  async function worker(){
    while(next<repos.length){
      const repo=repos[next++];
      try {
        const response=await get('repos/'+encodeURIComponent(owner)+'/'+encodeURIComponent(repo.name)+'/releases',{per_page:20});
        if(!Array.isArray(response))throw Error('Invalid GitHub releases response');
        releases[repo.name.toLowerCase()]=response.filter(r=>r?.draft===false).map(r=>({
          draft:false, prerelease:r.prerelease===true, tag_name:str(r.tag_name,300), name:str(r.name,300),
          published_at:str(r.published_at,40), body:str(r.body,25000),
          html_url:githubUrl(r.html_url,owner,repo.name,'/releases/'),
          assets:(Array.isArray(r.assets)?r.assets:[]).filter(a=>a&&githubUrl(a.browser_download_url,owner,repo.name,'/releases/download/')).map(a=>({
            name:str(a.name,255),size:Number.isSafeInteger(a.size)&&a.size>=0?a.size:null,
            browser_download_url:githubUrl(a.browser_download_url,owner,repo.name,'/releases/download/')
          }))
        }));
      }catch{failed++;}
    }
  }
  await Promise.all(Array.from({length:Math.min(3,repos.length)},worker));
  const result={schema:1,github:owner,fetchedAt:timestamp(),user:await profile,repos,releases,partial,releaseErrors:failed};
  return result;
}

function thumbnail(sizes){
  for(const name of ['maxres','standard','high','medium','default']){
    const value=ids.image(sizes?.[name]?.url);
    if(value)return value;
  }
  return '';
}
export async function fetchYouTubeSnapshot(get,config=youtube){
  const channel=ids.channel(config.channel), playlist=ids.playlist(config.playlist);
  if(!channel||!playlist)throw Error('Check channel and playlist configuration');
  const ch=(await get('channels',{part:'snippet,statistics',[channel.filter]:channel.value})).items[0];
  if(!ch||!ids.channelId.test(ch.id)||channel.filter==='id'&&ch.id!==channel.value)throw Error('YouTube channel unavailable');
  const rawCount=ch.statistics?.subscriberCount;
  const n=typeof rawCount==='string'&&/^\d+$/.test(rawCount)?Number(rawCount):null;
  const data={schema:1,channelRef:channel.value,fetchedAt:timestamp(),channel:{
    id:ch.id,title:str(ch.snippet?.title)||'YouTube',avatar:thumbnail(ch.snippet?.thumbnails),
    subscriberCount:!ch.statistics?.hiddenSubscriberCount&&Number.isSafeInteger(n)&&n>=0?n:null
  },playlist:{id:playlist,title:'Project videos'},videos:[],truncated:false,videoStatus:'unavailable'};
  try{
    const info=(await get('playlists',{part:'snippet',id:playlist})).items[0];
    if(!info||info.id!==playlist)throw Error('Playlist unavailable');
    data.playlist.title=str(info.snippet?.title)||'Project videos';
    const max=Math.min(500,Math.max(1,Math.floor(Number(config.maxVideos)||150)));
    let scanned=0,pageToken='',pages=0;
    const members=new Set();
    do{
      const response=await get('playlistItems',{part:'contentDetails',playlistId:playlist,maxResults:Math.min(50,max-scanned),...(pageToken?{pageToken}:{})});
      for(const item of response.items){
        if(scanned>=max)break;
        scanned++;
        const id=item?.contentDetails?.videoId;
        if(typeof id==='string'&&ids.videoId.test(id))members.add(id);
      }
      pageToken=typeof response.nextPageToken==='string'?response.nextPageToken:'';
      pages++;
    }while(pageToken&&scanned<max&&pages<=Math.ceil(max/50));
    data.truncated=!!pageToken;
    const ordered=[...members], lookup=new Map();
    for(let i=0;i<ordered.length;i+=50){
      const batch=ordered.slice(i,i+50);
      const response=await get('videos',{part:'snippet,status,contentDetails',id:batch.join(',')});
      for(const v of response.items)if(batch.includes(v?.id))lookup.set(v.id,v);
    }
    for(const id of ordered){
      const v=lookup.get(id);
      if(!v?.snippet||!v.status)continue;
      if(v.status.privacyStatus!=='public'&&!(config.includeUnlisted===true&&v.status.privacyStatus==='unlisted'))continue;
      if(config.ownVideosOnly!==false&&v.snippet.channelId!==ch.id)continue;
      data.videos.push({id,title:str(v.snippet.title)||'Untitled video',publishedAt:str(v.snippet.publishedAt,40),
        thumbnail:thumbnail(v.snippet.thumbnails)||'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg',
        duration:str(v.contentDetails?.duration,40),embeddable:v.status.embeddable===true});
    }
    data.videoStatus='ready';
  }catch{
    // Still publish the verified channel count if the playlist alone fails.
    data.videos=[];data.truncated=false;
  }
  data.fetchedAt=timestamp();
  return data;
}

const expiry=72*3600000;
function fresh(data){
  const age=Date.now()-Date.parse(data?.fetchedAt);
  return data?.schema===1&&Number.isFinite(age)&&age>=-300000&&age<=expiry;
}
async function readPrevious(filename,valid){
  try{const data=JSON.parse(await readFile(filename,'utf8'));return fresh(data)&&valid(data)?data:null;}catch{return null;}
}
async function writeSnapshot(filename,data){
  if(!data){await rm(filename,{force:true});return;}
  const temp=filename+'.tmp';
  await writeFile(temp,JSON.stringify(data)+'\n');
  await rename(temp,filename);
}
export async function refreshSnapshots({api=createApi(),output=path.join(root,'.cache/public-data')}={}){
  await mkdir(output,{recursive:true});
  const ghFile=path.join(output,'github.json'),ytFile=path.join(output,'youtube.json');
  const selector=ids.channel(youtube.channel),playlist=ids.playlist(youtube.playlist);
  const previousGitHub=await readPrevious(ghFile,d=>d.github===site.github&&Array.isArray(d.repos)&&d.releases);
  const previousYouTube=await readPrevious(ytFile,d=>d.channelRef===selector?.value&&d.playlist?.id===playlist&&Array.isArray(d.videos));
  let gh,yt;
  try {
    gh=await fetchGitHubSnapshot(api.github);
    if(gh.partial&&previousGitHub&&!previousGitHub.partial){
      gh={...previousGitHub,stale:true};
      console.warn('GitHub search incomplete; retaining last complete index.');
    }else console.log('GitHub snapshot: '+gh.repos.length+' projects, '+gh.releaseErrors+' release checks unavailable.');
  }catch{
    gh=previousGitHub?{...previousGitHub,stale:true}:null;
    console.warn('GitHub refresh unavailable; '+(gh?'retaining recent public snapshot.':'browser will use the public GitHub API.'));
  }
  await writeSnapshot(ghFile,gh);
  try{
    yt=await fetchYouTubeSnapshot(api.youtube);
    if(yt.videoStatus!=='ready'&&previousYouTube?.videoStatus==='ready'){
      yt={...previousYouTube,stale:true};
      console.warn('Playlist refresh unavailable; retaining recent data.');
    }else console.log('YouTube snapshot: '+yt.videos.length+' playlist videos; '+(yt.videoStatus==='ready'?'playlist ready.':'playlist unavailable.'));
  }catch{
    yt=previousYouTube?{...previousYouTube,stale:true}:null;
    console.warn('YouTube refresh unavailable; '+(yt?'retaining recent public snapshot.':'channel and playlist links remain available. Check the YOUTUBE_API_KEY secret.'));
  }
  await writeSnapshot(ytFile,yt);
  return {github:gh,youtube:yt};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await refreshSnapshots();
