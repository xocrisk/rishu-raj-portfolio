import {readFileSync,writeFileSync,readdirSync,cpSync,mkdirSync,rmSync} from 'node:fs';
import {join,extname} from 'node:path';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.png':'image/png','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8','.pdf':'application/pdf','.vcf':'text/vcard; charset=utf-8'};
const assets={};
function walk(dir,prefix=''){for(const d of readdirSync(dir,{withFileTypes:true})){const path=join(dir,d.name),url=prefix+'/'+d.name;if(d.isDirectory())walk(path,url);else assets[url]={type:mime[extname(d.name)]||'application/octet-stream',base64:readFileSync(path).toString('base64')}}}
walk('web');rmSync('dist',{recursive:true,force:true});mkdirSync('dist/server',{recursive:true});
cpSync('web','dist/public',{recursive:true});
const worker=readFileSync('worker/index.js','utf8').replace("import { assets } from './assets.js';",'const assets='+JSON.stringify(assets)+';');
writeFileSync('dist/server/index.js',worker);console.log('Built worker with '+Object.keys(assets).length+' embedded assets.');
