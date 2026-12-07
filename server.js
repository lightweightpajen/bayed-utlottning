// BAYED utlottning – inga externa beroenden, bara Node.js (>=18)
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000,DATA=process.env.DATA_FILE||path.join(__dirname,'data.json');
const PASS=process.env.ADMIN_PASSWORD||'';const WINNERS=3,TTL=30*60e3,PUB=path.join(__dirname,'public');
if(!PASS)console.warn('VARNING: sätt ADMIN_PASSWORD, annars är adminvyn låst.');
let db={entries:[],winners:[]};try{db=JSON.parse(fs.readFileSync(DATA,'utf8'))}catch{}
const save=()=>{fs.writeFileSync(DATA+'.tmp',JSON.stringify(db));fs.renameSync(DATA+'.tmp',DATA)};
const tokens=new Map(),norm=s=>s.toLowerCase().replace(/[\s\-().]/g,''),h=s=>crypto.createHash('sha256').update(s).digest();
const isAdmin=p=>!!PASS&&typeof p==='string'&&crypto.timingSafeEqual(h(p),h(PASS));
const send=(res,c,o)=>{res.writeHead(c,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(o))};
const readBody=req=>new Promise(r=>{let b='';req.on('data',c=>{b+=c;if(b.length>4e3)req.destroy()});req.on('end',()=>{try{r(JSON.parse(b))}catch{r({})}})});
const status=id=>{const t=tokens.get(id);if(db.winners.length)return'closed';if(!t||Date.now()-t.at>TTL)return'expired';return t.used?'used':'open'};
const types={'.html':'text/html;charset=utf-8','.css':'text/css','.png':'image/png','.js':'text/javascript'};
http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://x'),p=u.pathname;
 try{
 if(req.method==='POST'&&p==='/api/token'){
  for(const[k,t]of tokens)if(Date.now()-t.at>TTL)tokens.delete(k);
  if(tokens.size>3000)return send(res,429,{});
  const id=crypto.randomBytes(8).toString('base64url');tokens.set(id,{at:Date.now(),used:false});return send(res,200,{token:id})}
 if(req.method==='GET'&&p.startsWith('/api/token/'))return send(res,200,{status:status(p.slice(11))});
 if(req.method==='GET'&&p==='/api/state')return send(res,200,{count:db.entries.length,winners:db.winners.map(w=>w.name)});
 if(req.method==='POST'&&p==='/api/register'){
  const b=await readBody(req),name=String(b.name||'').trim().slice(0,80),contact=String(b.contact||'').trim().slice(0,120);
  const s=status(String(b.token));if(s!=='open')return send(res,409,{error:s});
  if(name.length<2||contact.length<5)return send(res,400,{error:'invalid'});
  if(db.entries.some(e=>norm(e.contact)===norm(contact)))return send(res,409,{error:'duplicate'});
  tokens.get(b.token).used=true;db.entries.push({name,contact,at:new Date().toISOString()});save();return send(res,200,{ok:true})}
 if(req.method==='POST'&&p.startsWith('/api/admin/')){
  const b=await readBody(req);if(!isAdmin(b.password))return send(res,401,{error:'password'});
  const a=p.slice(11);
  if(a==='entries')return send(res,200,{entries:db.entries,winners:db.winners});
  if(a==='draw'){
   if(db.winners.length>=WINNERS)return send(res,409,{error:'done'});
   const pool=db.entries.filter(e=>!db.winners.includes(e));if(!pool.length)return send(res,409,{error:'empty'});
   db.winners.push(pool[crypto.randomInt(pool.length)]);save();return send(res,200,{winners:db.winners})}
  if(a==='reset'){db={entries:[],winners:[]};tokens.clear();save();return send(res,200,{ok:true})}
  return send(res,404,{})}
 let f=p==='/'?'index.html':p==='/admin'?'admin.html':p.startsWith('/r/')?'register.html':p.slice(1);
 const fp=path.join(PUB,path.normalize(f));if(!fp.startsWith(PUB)||!fs.existsSync(fp)||fs.statSync(fp).isDirectory()){res.writeHead(404);return res.end('Not found')}
 res.writeHead(200,{'Content-Type':types[path.extname(fp)]||'application/octet-stream'});fs.createReadStream(fp).pipe(res);
 }catch(e){console.error(e);if(!res.headersSent)send(res,500,{})}
}).listen(PORT,()=>console.log('Körs på port '+PORT));
