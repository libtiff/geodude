import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createApi,fetchGitHubSnapshot,fetchYouTubeSnapshot,refreshSnapshots} from './refresh-data.mjs';

const owner='libtiff', playlist='PL1E02C2A4F7A2DB58', channel='UC'+'a'.repeat(22);
const repo=(name,topics,extra={})=>({name,topics,owner:{login:owner},private:false,archived:false,fork:false,visibility:'public',description:name,language:'C',...extra});
const repos=[repo('ExamplePSP',['dev','psp']),repo('ExampleMulti',['dev','windows','scripts']),repo('NoDev',['windows']),repo('NoType',['dev']),repo('Private',['dev','psp'],{private:true}),repo('Internal',['dev','psp'],{visibility:'internal'}),repo('Fork',['dev','psp'],{fork:true}),repo('Archived',['dev','psp'],{archived:true}),repo('Other',['dev','psp'],{owner:{login:'other'}}),repo('libtiff.github.io',['dev','windows']),repo('ExamplePSP',['dev','psp'])];
const asset='https://github.com/libtiff/ExamplePSP/releases/download/v1/EBOOT.PBP';
const release={draft:false,tag_name:'v1',name:'Test release',published_at:'2026-12-01T12:00:00Z',html_url:'https://github.com/libtiff/ExamplePSP/releases/tag/v1',body:'Test notes',assets:[{name:'EBOOT.PBP',browser_download_url:asset,size:123},{name:'invalid',browser_download_url:'https://example.com/hidden',size:5}]};
const calls=[];
async function gh(resource,params){
  calls.push([resource,params]);
  if(resource==='users/libtiff')return {name:'Example Developer',email:'not-for-public-cache@example.invalid',avatar_url:'https://avatars.githubusercontent.com/u/123'};
  if(resource==='search/repositories')return {items:repos,total_count:repos.length,incomplete_results:false};
  if(resource==='repos/libtiff/ExamplePSP/releases')return [release,{...release,draft:true,tag_name:'draft'}];
  if(resource==='repos/libtiff/ExampleMulti/releases')return [];
  throw Error('Unexpected request');
}
const videoIds=Array.from({length:6},(_,i)=>'a'.repeat(10)+i);
const video=(i,extra={})=>({id:videoIds[i],snippet:{title:'Example video '+i,channelId:channel,publishedAt:'2026-12-01T12:00:00Z'},status:{privacyStatus:'public',embeddable:true},contentDetails:{duration:'PT1M'},...extra});
async function yt(resource,params){
  if(resource==='channels'){assert.equal(params.forHandle,'@bboyjcm');return {items:[{id:channel,snippet:{title:'Example channel'},statistics:{subscriberCount:'1230',hiddenSubscriberCount:false}}]};}
  if(resource==='playlists'){assert.equal(params.id,playlist);return {items:[{id:playlist,snippet:{title:'Example playlist'}}]};}
  if(resource==='playlistItems'){
    assert.equal(params.playlistId,playlist);
    return params.pageToken?{items:[...videoIds.slice(2),videoIds[0]].map(videoId=>({contentDetails:{videoId}}))}:{items:videoIds.slice(0,2).map(videoId=>({contentDetails:{videoId}})),nextPageToken:'next'};
  }
  if(resource==='videos')return {items:[video(5,{status:{privacyStatus:'public',embeddable:false}}),video(4,{snippet:{channelId:'UC'+'b'.repeat(22),title:'Other channel'}}),video(2,{status:{privacyStatus:'unlisted',embeddable:true}}),video(1,{status:{privacyStatus:'private',embeddable:true}}),video(0)]};
  throw Error('Unexpected request');
}

test('GitHub snapshot preserves topic filtering and excludes drafts/non-public metadata',async()=>{
  const data=await fetchGitHubSnapshot(gh);
  assert.deepEqual(Array.from(data.repos,r=>r.name),['ExamplePSP','ExampleMulti']);
  assert.equal(data.releases.examplepsp.length,1);
  assert.equal(data.releases.examplepsp[0].assets.length,1);
  assert.equal(data.releases.examplepsp[0].assets[0].browser_download_url,asset);
  assert.equal(data.releases.examplemulti.length,0);
  assert.equal(data.user.email,undefined);
  assert.ok(calls.some(([resource,params])=>resource==='search/repositories'&&params.q.includes('topic:dev is:public')));
  assert.equal(calls.filter(([resource])=>resource.endsWith('/releases')).length,2);
});
test('YouTube snapshot contains only public own playlist members in playlist order',async()=>{
  const data=await fetchYouTubeSnapshot(yt);
  assert.equal(data.channelRef,'@bboyjcm');
  assert.equal(data.channel.subscriberCount,1230);
  assert.equal(data.videoStatus,'ready');
  assert.deepEqual(data.videos.map(v=>v.id),[videoIds[0],videoIds[5]]);
  assert.equal(data.videos[1].embeddable,false);
});
test('YouTube playlist unavailable still returns the verified channel',async()=>{
  const data=await fetchYouTubeSnapshot(async(resource,params)=>resource==='channels'?yt(resource,params):Promise.reject(Error('not available')));
  assert.equal(data.channel.subscriberCount,1230);
  assert.equal(data.videoStatus,'unavailable');
  assert.equal(data.videos.length,0);
});
test('credentials are request headers only and no redirect is followed',async()=>{
  const captured=[];
  const api=createApi(async (url,options)=>{
    captured.push({url:String(url),options});return {ok:true,json:async()=>({items:[]})};
  },{githubToken:'fake-test-gh-token',youtubeKey:'fake-test-yt-key'});
  await api.github('search/repositories',{q:'topic:dev'});
  await api.youtube('channels',{forHandle:'@bboyjcm'});
  assert.equal(captured[0].options.headers.Authorization,'Bearer fake-test-gh-token');
  assert.equal(captured[1].options.headers['X-Goog-Api-Key'],'fake-test-yt-key');
  assert.ok(captured.every(c=>!c.url.includes('fake-test')&&c.options.redirect==='error'));
});
test('failed or missing APIs reuse only recent matching snapshots, not expired ones',async()=>{
  // Use repository-local scratch in restricted environments.
  const dir=await mkdtemp(path.join(process.cwd(),'.snapshot-test-'));
  const unavailable=async()=>{throw Error('offline');};
  try{
    await refreshSnapshots({output:dir,api:{github:gh,youtube:yt}});
    const file=path.join(dir,'youtube.json');
    const before=JSON.parse(await readFile(file,'utf8'));
    const cached=await refreshSnapshots({output:dir,api:{github:unavailable,youtube:unavailable}});
    assert.equal(cached.youtube.stale,true);assert.equal(cached.github.stale,true);
    assert.equal(cached.youtube.fetchedAt,before.fetchedAt);
    await writeFile(file,JSON.stringify({...before,fetchedAt:'2000-01-01T00:00:00Z'}));
    const expired=await refreshSnapshots({output:dir,api:{github:unavailable,youtube:unavailable}});
    assert.equal(expired.youtube,null);
    await assert.rejects(readFile(file),{code:'ENOENT'});
  }finally{await rm(dir,{recursive:true,force:true});}
});
