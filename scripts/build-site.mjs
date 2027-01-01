/** Assemble only static site assets; no repository settings, scripts, or PHP. */
import {cp, mkdir, rm, stat, lstat, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {buildRetro} from './build-retro.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const dest = path.join(root, '_site');
await rm(dest, {recursive:true, force:true});
await mkdir(dest, {recursive:true});
for (const name of ['index.html','downloads.html','css','js','fonts','img','files']) {
  await cp(path.join(root,name),path.join(dest,name),{recursive:true,filter:async src=>{
    const filename=path.basename(src);
    const info=await lstat(src);
    // Do not publish symlinks, hidden files, secret files, or PHP.
    return !info.isSymbolicLink() && !filename.startsWith('.') && !/\.(php\d*|phtml|pem|key|env)$/i.test(filename);
  }});
}
await mkdir(path.join(dest,'data'),{recursive:true});
for (const name of ['youtube.json','github.json']) {
  const src=path.join(root,'.cache/public-data',name);
  if(await stat(src).then(s=>s.isFile()).catch(()=>false))await cp(src,path.join(dest,'data',name));
}
await buildRetro({destination:path.join(dest,'retro'),snapshotDir:path.join(root,'.cache/public-data')});
await writeFile(path.join(dest,'.nojekyll'),'');
console.log('Static Pages artifact assembled in _site/');
