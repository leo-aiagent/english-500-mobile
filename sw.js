const PREFIX="english500-mobile-", SHELL="english500-mobile-shell-cde492504ae7", AUDIO="english500-mobile-audio-021b5528c05e", FILES=["assets/main-CilB00Ay.css","assets/main-DWu81mn9.js","data/lessons.csv","data/lessons.json","data/statistics.json","data/vocabulary.csv","data/vocabulary.json","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon.svg","icons/maskable-512.png","index.html","manifest.webmanifest","shortcut.html"];
const root=new URL(self.registration.scope),urlFor=p=>new URL(p,root).href;
self.addEventListener('install',event=>event.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES.map(path=>new Request(urlFor(path),{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==SHELL&&k!==AUDIO).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
async function ranged(response,range){
  if(!range||!response.ok)return response;
  const match=/^bytes=(\d+)-(\d*)$/.exec(range);if(!match)return response;
  const bytes=await response.arrayBuffer(),start=Number(match[1]),end=match[2]?Math.min(Number(match[2]),bytes.byteLength-1):bytes.byteLength-1;
  if(start>end||start>=bytes.byteLength)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.byteLength}});
  return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':response.headers.get('Content-Type')||'audio/mpeg','Content-Range':'bytes '+start+'-'+end+'/'+bytes.byteLength,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==root.origin||!url.pathname.startsWith(root.pathname))return;
  const relative=url.pathname.slice(root.pathname.length);
  if(relative.startsWith('api/'))return;
  if(relative.startsWith('audio/')&&relative.endsWith('.mp3')){
    event.respondWith((async()=>{const c=await caches.open(AUDIO);let r=await c.match(url.href);if(!r){try{r=await fetch(url.href);if(r.status===200&&r.headers.get('Content-Type')?.includes('audio'))await c.put(url.href,r.clone());}catch{return new Response('音频尚未缓存',{status:503});}}return ranged(r,req.headers.get('range'));})());return;
  }
  event.respondWith((async()=>{
    const c=await caches.open(SHELL);
    if(relative==='manifest.webmanifest'){
      try{const r=await fetch(req,{cache:'no-cache'});if(r.ok && r.headers.get('Content-Type')?.toLowerCase().includes('json')){await c.put(urlFor(relative),r.clone());return r;}}catch{}
      const saved=await c.match(urlFor(relative));if(saved)return saved;
    }
    if(req.mode==='navigate'){
      try{const r=await fetch(req);if(r.ok)return r;}catch{}
      const entry=relative==='shortcut.html'?'shortcut.html':'index.html';
      const index=await c.match(urlFor(entry));if(index){const headers=new Headers(index.headers);headers.delete('content-encoding');headers.delete('content-length');return new Response(index.body,{status:200,headers});}
      return new Response('请首次联网加载课程',{status:503});
    }
    const cached=await c.match(req);if(cached)return cached;
    try{return await fetch(req);}catch{return new Response('此内容尚未缓存',{status:503});}
  })());
});
