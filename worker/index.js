import { assets } from './assets.js';
const MAX_FIELD=1200;
function json(value,status=200){return Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
function isOwner(request, env) {
  return Boolean(env.ADMIN_TOKEN) &&
    request.headers.get('Authorization') === 'Bearer ' + env.ADMIN_TOKEN;
}
const keys=['heroTagline','founderIntro','ventureTitle','ventureText','classroomTitle','classroomText','menuTitle','menuText','patentTitle','patentText','recognitionText','cognizanceCredential','googleCredential','journalText','newProjectTitle','newProjectText','newCredentialTitle','newCredentialText'];
function sanitize(value){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Expected a content object');
 const result={};for(const k of keys){if(k in value){if(typeof value[k]!=='string'||value[k].length>MAX_FIELD)throw Error('Each field must be text under 1,200 characters');result[k]=value[k].trim()}}
 return result;
}
async function content(env){const row=await env.DB.prepare('SELECT body, updated_at FROM portfolio_content WHERE id = 1').first();return row?{content:sanitize(JSON.parse(row.body)),updatedAt:row.updated_at}:{content:{},updatedAt:null}}
async function viewCount(env){const day=new Date().toISOString().slice(0,10);await env.DB.prepare('INSERT INTO portfolio_metrics(day, views) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET views=views+1').bind(day).run()}
async function metrics(env){const rows=await env.DB.prepare('SELECT day, views FROM portfolio_metrics ORDER BY day DESC LIMIT 30').all();const total=await env.DB.prepare('SELECT COALESCE(SUM(views),0) AS total FROM portfolio_metrics').first();return{total:total?.total||0,days:rows.results||[]}}
export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url), path=url.pathname;
  try{
   if(path==='/api/content' && request.method==='GET'){return json(await content(env))}
   if(path==='/api/admin' && request.method==='GET'){
    if(!isOwner(request, env))return json({error:'Owner access required'},403);
    return json({...(await content(env)),metrics:await metrics(env)})
   }
   if(path==='/api/admin'&&request.method==='POST'){
    if(!isOwner(request, env))return json({error:'Owner access required'},403);
    if(request.headers.get('Origin')!==url.origin || !request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Same-origin JSON request required'},403);
    const raw=await request.text();if(raw.length>20000)return json({error:'Content is too large'},413);
    let incoming;try{incoming=sanitize(JSON.parse(raw))}catch(e){return json({error:e.message},400)}
    const updatedAt=new Date().toISOString();
    await env.DB.prepare('INSERT INTO portfolio_content(id,body,updated_at) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body,updated_at=excluded.updated_at').bind(JSON.stringify(incoming),updatedAt).run();
    return json({content:incoming,updatedAt});
   }
   if(path.startsWith('/api/'))return json({error:'Not found'},404);
   if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
   const key=path==='/'?'/index.html':path;
   const asset=assets[key];if(!asset)return new Response('Not found',{status:404});
   if(key==='/index.html'&&request.method==='GET'&&env.DB)ctx.waitUntil(viewCount(env).catch(()=>{}));
   const headers={'Content-Type':asset.type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Cache-Control':key==='/index.html'?'private,no-store':'private,max-age=3600'};
   if(key.endsWith('.vcf'))headers['Content-Disposition']='attachment; filename="Rishu_Raj.vcf"';
   if(key.endsWith('.pdf'))headers['Content-Disposition']='attachment; filename="Rishu_Raj_Resume.pdf"';
   return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(asset.base64),c=>c.charCodeAt(0)),{headers});
  }catch(e){return json({error:'Temporarily unavailable'},503)}
 }
};
