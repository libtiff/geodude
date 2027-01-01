import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {mkdtemp,readFile,writeFile,readdir,rm,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildRetro} from './build-retro.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const detector=await readFile(path.join(root,'js/edition.js'),'utf8');
function detect({ua='Mozilla/5.0 modern',modern=true,pathname='/',search='',hash='',stored=null,storage=true}={}){
  let redirected=null,saved=stored;
  const window={location:{pathname,search,hash,replace(v){redirected=v}},localStorage:{getItem(){if(!storage)throw Error('blocked');return saved},setItem(k,v){if(!storage)throw Error('blocked');saved=v}}};
  if(modern)Object.assign(window,{fetch(){},Promise,URL,URLSearchParams,AbortSignal,CSS:{supports(){return true}}});
  vm.runInNewContext(detector,{window,navigator:{userAgent:ua},document:{createElement(){return modern?{showModal(){}}:{}}}});
  return {redirected,saved,remember:window.LibtiffEdition.remember};
}
test('modern capable browsers stay on Current; PS2/PSP and limited browsers go Retro',()=>{
  assert.equal(detect().redirected,null);
  assert.equal(detect({ua:'Mozilla/5.0 (PlayStation 2)'}).redirected,'retro/index.html');
  assert.equal(detect({ua:'PS2Browser/0.14'}).redirected,'retro/index.html');
  assert.equal(detect({ua:'Mozilla/4.0 (PSP (PlayStation Portable)); NetFront'}).redirected,'retro/index.html');
  assert.equal(detect({ua:'Mozilla/4.0 MSIE 5.5',modern:false}).redirected,'retro/index.html');
  assert.equal(detect({modern:false,storage:false}).redirected,'retro/index.html');
});
test('redirect respects platforms, archive route, content anchors and manual override',()=>{
  assert.equal(detect({modern:false,hash:'#ps2/PS2Tube'}).redirected,'retro/ps2.html');
  assert.equal(detect({modern:false,pathname:'/geodude/downloads.html',search:'?platform=windows&q=demo'}).redirected,'retro/pc.html#downloads');
  assert.equal(detect({modern:false,pathname:'/downloads.html'}).redirected,'retro/downloads.html');
  assert.equal(detect({modern:false,hash:'#videos'}).redirected,'retro/index.html#videos');
  assert.equal(detect({modern:false,hash:'#constructor'}).redirected,'retro/index.html');
  assert.equal(detect({stored:'retro'}).redirected,'retro/index.html');
  assert.equal(detect({stored:'retro',search:'?edition=current',modern:false}).redirected,null);
  assert.equal(detect({stored:'retro',search:'?edition=current'}).saved,'current');
  assert.equal(detect({search:'?edition=retro'}).redirected,'retro/index.html');
  assert.equal(detect({stored:'current',modern:false}).redirected,null);
});
test('static retro pages use public snapshots, download links, playlist links and no executable browser code', async()=>{
  const tmp=await mkdtemp(path.join(process.cwd(),'.retro-test-'));
  const snaps=path.join(tmp,'snapshots'),dist=path.join(tmp,'retro');
  await mkdir(snaps);
  const channel='UC'+'a'.repeat(22), now=new Date().toISOString();
  const repo=(name,topics,extra={})=>({name,topics,owner:{login:'libtiff'},private:false,archived:false,fork:false,description:'Repository <script>test</script>',html_url:'https://github.com/libtiff/'+name,language:'C',...extra});
  const github={schema:1,github:'libtiff',fetchedAt:now,user:{name:'Example Developer'},repos:[
    repo('ExamplePSP',['dev','psp']),repo('ExampleMulti',['dev','windows','scripts']),repo('NoDev',['windows']),repo('PrivateFixtureRepo',['dev','ps2'],{private:true})
  ],releases:{examplepsp:[{draft:false,tag_name:'v1.0',name:'First',published_at:now,body:'- Corrected a bug',assets:[{name:'EBOOT.PBP',size:1200,browser_download_url:'https://github.com/libtiff/ExamplePSP/releases/download/v1/EBOOT.PBP'}]}],examplemulti:[]}};
  const youtube={schema:1,channelRef:'@bboyjcm',fetchedAt:now,channel:{id:channel,title:'Example channel',subscriberCount:1230},playlist:{id:'PL1E02C2A4F7A2DB58'},videos:[{id:'abcdefghijk',title:'Example demo'}]};
  try{
    await writeFile(path.join(snaps,'github.json'),JSON.stringify(github));
    await writeFile(path.join(snaps,'youtube.json'),JSON.stringify(youtube));
    const result=await buildRetro({destination:dist,snapshotDir:snaps});
    assert.ok(result.projects>=2);assert.ok(result.files>=1);
    const files=await readdir(dist);
    const pages=await Promise.all(files.map(async name=>[name,await readFile(path.join(dist,name),'utf8')]));
    const all=pages.map(([,text])=>text).join('\n');
    const lookup=new Map(pages);
    assert.match(lookup.get('index.html'),/1,230 subscribers/);
    assert.match(lookup.get('index.html'),/Example demo/);
    assert.match(lookup.get('psp.html'),/ExamplePSP/);
    assert.match(lookup.get('pc.html'),/ExampleMulti/);
    assert.match(lookup.get('scripts.html'),/ExampleMulti/);
    assert.match(all,/EBOOT.PBP/);
    assert.match(all,/Corrected a bug/);
    assert.match(all,/&lt;script&gt;test&lt;\/script&gt;/);
    assert.doesNotMatch(all,/<script\b|<iframe\b|<style\b|<link\b|<img\b|NoDev|PrivateFixtureRepo/i);
    assert.ok(pages.every(([,text])=>/^[\x00-\x7f]*$/.test(text)));
    for(const [name,text] of pages){
      for(const match of text.matchAll(/href="([^"]+)"/g)){
        const url=match[1].split(/[?#]/)[0];
        if(url&& !url.startsWith('../')&&!url.startsWith('http')&&!url.startsWith('mailto:')&&!url.startsWith('/'))assert.ok(lookup.has(url),name+' -> '+url);
      }
    }
    await writeFile(path.join(snaps,'github.json'),JSON.stringify({...github,fetchedAt:'2000-01-01T00:00:00Z'}));
    await writeFile(path.join(snaps,'youtube.json'),JSON.stringify({...youtube,fetchedAt:'2000-01-01T00:00:00Z'}));
    await buildRetro({destination:dist,snapshotDir:snaps});
    assert.doesNotMatch(await readFile(path.join(dist,'index.html'),'utf8'),/1,230 subscribers|Example demo/);
    assert.doesNotMatch(await readFile(path.join(dist,'psp.html'),'utf8'),/ExamplePSP/);
  }finally{await rm(tmp,{recursive:true,force:true});}
});
