// Rebuild from phone/qa with node make-worker.mjs when static assets change.
const RELEASE = 'a212663ee12c44b18141fd20';
const FILES = {
  "./": [
    "0f84590003131f6092a4a00cfca813f1cf2041aadb3150bf143867e682404234",
    "text/html; charset=utf-8"
  ],
  "manifest.webmanifest": [
    "8d54878da1482ea45c758b14d7dbfefd8227d5ac88c768cb567a5f2fd5b60fe9",
    "application/manifest+json"
  ],
  "style.css": [
    "0c6f37971a21a0aa0e9435212a99bba76d2bec4805c1cead5771c0adfbc5bdc6",
    "text/css; charset=utf-8"
  ],
  "app.js": [
    "d0c19027cf5eedbfab7e7e290b82c8d6904d5c9c428c6bf016777240d829111a",
    "text/javascript; charset=utf-8"
  ],
  "player.js": [
    "325ce2a6d5aefadbd3d803f7b00726f763bdcf92bf3caefc97bd69f64b04cf1a",
    "text/javascript; charset=utf-8"
  ],
  "clips.js": [
    "e033698a5fc5cab6696ebf8bb387e4f0035c9c8b4522c88451c15aa4b73224ad",
    "text/javascript; charset=utf-8"
  ],
  "speech.js": [
    "814e166460102bd7b1fffba7656fc3113a7ba15664730d09e315e7f4eaddf250",
    "text/javascript; charset=utf-8"
  ],
  "views.js": [
    "f7030f4c5c4390579be8684ea8db00d45b70f96254fbbe32b4836cf46d244c91",
    "text/javascript; charset=utf-8"
  ],
  "practice.js": [
    "58f5894b1e9bc8f27a99a93aba41303c67e1aeb231f15dc4118406c03e7effa5",
    "text/javascript; charset=utf-8"
  ],
  "icons.js": [
    "0db3fa22cb07e137bc406afa6419847864a74069c39e12f9f864cf2615f7a94a",
    "text/javascript; charset=utf-8"
  ],
  "lessons.js": [
    "8c187c7a04f27bdb63b5c06a5e8515d5af5a65035f0b98e06fcd409f37b5f703",
    "text/javascript; charset=utf-8"
  ],
  "recorder.js": [
    "521ba9259dd13193acce3a62fdb192f41c7b0f8b75fb5ceff5a96f7a36fde5f0",
    "text/javascript; charset=utf-8"
  ],
  "offline.js": [
    "899b8cf7be4f99a81ac205a4c05b52b0cfab6ceb97badabd65a84189c60594eb",
    "text/javascript; charset=utf-8"
  ],
  "sync-api.js": [
    "0e37cedadfab1b49d3b1c89ca971ba90e6d79ce11c9ae3e8df71d8333f821a14",
    "text/javascript; charset=utf-8"
  ],
  "sync-store.js": [
    "195c40fbc50af1c69f8f19323ed765968724791bf6d16f8282f161f92dc03353",
    "text/javascript; charset=utf-8"
  ],
  "sync.js": [
    "3927a5c4dc5e0b5e6b94d37fb5d6dffee3a380eccd24e3932f8972c122f2f8c1",
    "text/javascript; charset=utf-8"
  ],
  "breaks.js": [
    "59054c3fac746491e287ed4ce10f92fcb40e5ac9511c4ae4ca77b248c0b366eb",
    "text/javascript; charset=utf-8"
  ],
  "lines.bin": [
    "b89723fe713a6cfbb1601c5b6aaac519a305c784809b6c9ba0c13e0b42c4c3db",
    "application/octet-stream"
  ],
  "assets/airport.jpg": [
    "2785254685194b3dfdd6a474558465b4f5b9c9cb423b85b203735b31105eda6a",
    "image/jpeg"
  ],
  "assets/hotel.jpg": [
    "532d4999ccc9f5263f95a5d47818235994b888f91146e0ca07ee09fa536c2c8d",
    "image/jpeg"
  ],
  "assets/cafe.jpg": [
    "0ad618b78fb72ad55749b1e07e33b46bd65daf299d6736de27f5de29d05b835c",
    "image/jpeg"
  ],
  "assets/icon-180.png": [
    "c5e4ee2a78a5a25c3e5694dc5bf5b39acf48e029e47b49e73d4aaf3bc25623d4",
    "image/png"
  ],
  "assets/icon-192.png": [
    "47ac287b072714ec4636e219bdda6f3614f3e864831c450567308bd0c06e62fa",
    "image/png"
  ],
  "assets/icon-512.png": [
    "40337659849875223f44ca7e1ae1a49fe10c7eff4dac93311d37c7d6a97c451f",
    "image/png"
  ],
  "assets/mark.svg": [
    "bfc0aebb508b8746b447c3922d754250d2e54ba0ab90a352c91897c5370e68bd",
    "image/svg+xml"
  ],
  "audio/airport-0.wav": [
    "b61d3a392a19f39f3c4e0bed384abe6e74f4b63f86f99de898010bda1875ee9f",
    "audio/wav"
  ],
  "audio/airport-1.wav": [
    "f70aea2f50ab94f64b4e042aebbac6f68a53c2bf5b6d2b588727251e35a06361",
    "audio/wav"
  ],
  "audio/airport-2.wav": [
    "33d93801abead8c7c0f9d463e01455c7db20ba9917867cf44cfa9812083c3095",
    "audio/wav"
  ],
  "audio/airport-3.wav": [
    "d2cf62b3304002467e78fd816214fc0cc7bbdef4e657b2fedad83d5a5ebfe981",
    "audio/wav"
  ],
  "audio/cafe-0.wav": [
    "4487511af6968340dbc490e7c365dc6a5321846e45c937ea2e93465fed9f9d55",
    "audio/wav"
  ],
  "audio/cafe-1.wav": [
    "1ccc8a4a11947e00d445af95403256f28c0b8bce803c42ae63313120999ad632",
    "audio/wav"
  ],
  "audio/cafe-2.wav": [
    "43e1f65c46b8937ea086d5211afcca3e7b2aa0150287541e08f6f0cf027eabc3",
    "audio/wav"
  ],
  "audio/cafe-3.wav": [
    "00038889b40843bb87591921af8c52af68258ed25279ca2a1a94b7cf95c037ac",
    "audio/wav"
  ],
  "audio/hotel-0.wav": [
    "ea18de4cfc17db155bc8d2f9f1a710f52ae5148a8ce893c40a4ea72f9cadb598",
    "audio/wav"
  ],
  "audio/hotel-1.wav": [
    "514bc5dd245fae56a2f919b97160a9d6988174e4dca098e94e31a186a954f859",
    "audio/wav"
  ],
  "audio/hotel-2.wav": [
    "f305ad130cae3e617a8e89dbdcd131657c63759111794fd67d83738ffd2fb1c5",
    "audio/wav"
  ],
  "audio/hotel-3.wav": [
    "af40c7b5c85f5a8f77dfc821a007f1a023118246ec2d0cd9740034d272ff2339",
    "audio/wav"
  ]
};
const ENTRY = "<!doctype html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"application-name\" content=\"阿澈旅行英语\">\n<meta name=\"lesson-revision\" content=\"audio32-rc2\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content\">\n<meta name=\"theme-color\" content=\"#075e57\">\n<meta name=\"apple-mobile-web-app-capable\" content=\"yes\">\n<meta name=\"apple-mobile-web-app-status-bar-style\" content=\"black-translucent\">\n<meta name=\"apple-mobile-web-app-title\" content=\"阿澈旅行英语\">\n<meta name=\"description\" content=\"在洛杉矶旅行的第一天，从一句问话开始练口语。\">\n<title>阿澈旅行英语 · 洛杉矶</title>\n<link rel=\"manifest\" href=\"./manifest.webmanifest\">\n<link rel=\"icon\" href=\"./assets/mark.svg\" type=\"image/svg+xml\">\n<link rel=\"apple-touch-icon\" href=\"./assets/icon-180.png\">\n<link rel=\"stylesheet\" href=\"./style.css\">\n</head>\n<body>\n<main id=\"player\">\n <section class=\"scene\" aria-label=\"旅行情境\">\n  <img class=\"photo\" id=\"photo\" src=\"./assets/airport.jpg\" fetchpriority=\"high\" alt=\"\">\n  <header class=\"topbar\">\n   <button id=\"route\" aria-label=\"打开旅行路线\" title=\"旅行路线\" data-action=\"route\"></button>\n   <button class=\"place\" id=\"city\" data-action=\"route\" title=\"旅行路线\"></button>\n   <button id=\"menu\" aria-label=\"练习档案和设置\" title=\"练习档案和设置\" data-action=\"menu\"></button>\n  </header>\n  <button class=\"pack\" id=\"pack\" data-action=\"pack\" aria-live=\"polite\"><span id=\"packLabel\">检查离线课包</span></button>\n  <div class=\"caption\">\n    <button data-action=\"task\" class=\"captionbtn\" aria-label=\"查看本幕任务\">\n      <span class=\"loc\" id=\"loc\"></span>\n      <span class=\"scene-name\"><span id=\"title\"></span><span id=\"info\"></span></span>\n    </button>\n    <div class=\"steps\" id=\"steps\"></div>\n  </div>\n </section>\n <section class=\"console\" aria-label=\"听与说\">\n  <div class=\"inner\">\n   <div class=\"signature\"><img src=\"./assets/mark.svg\" alt=\"\">阿澈旅行英语<button data-action=\"history\" id=\"archive\"></button></div>\n   <div class=\"soundrow\">\n   <button class=\"playerrow\" data-action=\"play\" id=\"playbar\" aria-label=\"播放英文\">\n    <span class=\"playcircle\" id=\"playicon\"></span><span id=\"wave\" aria-hidden=\"true\"></span>\n    <span id=\"duration\">0:00</span>\n   </button>\n   <button id=\"save\" data-action=\"save\"></button>\n   </div>\n   <div class=\"words\" aria-live=\"polite\">\n    <button id=\"sentence\" lang=\"en-US\" data-action=\"text\"></button>\n    <p hidden id=\"translation\"></p>\n   </div>\n   <div class=\"utilities\">\n    <button id=\"slow\" data-action=\"slow\"></button>\n    <button id=\"original\" data-action=\"original\" aria-controls=\"sentence\"></button>\n    <button id=\"translate\" data-action=\"translate\"></button>\n    <button id=\"split\" data-action=\"split\"></button>\n   </div>\n   <button class=\"goal\" id=\"goal\" data-action=\"task\"></button>\n   <div class=\"respond\">\n      <button id=\"mic\" class=\"big primary\" aria-label=\"按住录音，或轻点开始录音\" title=\"录音只在本机回听\"></button>\n    <button class=\"keyboard\" data-action=\"keys\" id=\"keyboard\" aria-label=\"用键盘回答\" title=\"用键盘回答\"></button>\n   </div>\n   <p class=\"desktop-note\">轻点也能录音和回听。需要在线听写时，点键盘。</p>\n  </div>\n  <div id=\"ending\" class=\"modalroot\" hidden></div>\n </section>\n</main>\n<dialog id=\"sheet\" aria-labelledby=\"modalTitle\"><div class=\"modalroot\" id=\"modal\"></div></dialog>\n<dialog id=\"listening\" aria-labelledby=\"miclabel\">\n  <div class=\"listenbox\">\n    <div class=\"soundpulse\"></div><strong id=\"miclabel\"></strong>\n    <span id=\"heard\" role=\"status\"></span>\n    <button id=\"cancelmic\" class=\"textlink\" data-action=\"cancelMic\" aria-live=\"polite\">取消</button>\n    <button id=\"stopmic\" class=\"big primary\" data-action=\"stopMic\">说完了</button>\n  </div>\n</dialog>\n<div id=\"toast\" role=\"status\" aria-live=\"polite\" hidden></div>\n<a id=\"boot\" href=\"./\">首次打开需要联网。加载中断时点这里重试</a>\n<noscript>请开启 JavaScript 后再练习。</noscript>\n<script type=\"module\" src=\"./app.js\"></script>\n</body>\n</html>\n";
// A worker owns exactly one immutable release at this URL scope.
const home = self.registration.scope;
const prefix = 'ache-departure-' + home + '-';
const name = prefix + 'pack-' + RELEASE;
const assets = new Map(Object.entries(FILES).map(([path, spec]) => [new URL(path, home).href, spec]));
const total = assets.size;
const linePack = new URL('lines.bin',home).href;
const revision = ENTRY.match(/name="lesson-revision" content="([^"]+)"/)?.[1];
const homeFile = new URL('index.html',home).href;
const mine = url => url === home || url === homeFile;
let job;
const owned = key => key.startsWith(prefix) && /^(1|pack-[0-9a-f]{24})$/.test(key.slice(prefix.length));
const reportHeader='X-Lesson-Transfer';
let lastReport;

async function valid(data, hash) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',data));
  return Array.from(digest, b => b.toString(16).padStart(2,'0')).join('') === hash;
}

async function read(cache,url) {
  const response = await cache.match(url);
  if (!response || response.status !== 200) return null;
  const [hash,type] = assets.get(url);
  if (response.headers.get('Content-Type') !== type) return null;
  const data = await response.arrayBuffer();
  if (!await valid(data,hash)) return null;
  return new Response(data,{headers:{'Content-Type':type,'Content-Length':String(data.byteLength)}});
}

// Only byte-identical, public lesson files can enter Cache Storage. The offline
// document is the shipped HTML, never a hosting wrapper, login or error page.
async function retrieve(url,stats) {
  const [hash,type] = assets.get(url);
  let data;
  if (url === home) {
    data = new TextEncoder().encode(ENTRY);
    if (stats) stats.built++;
  } else {
    const control = new AbortController();
    const timeout = setTimeout(() => control.abort(),url===linePack?150000:15000);
    try {
      const res = await fetch(url,{signal:control.signal,mode:'same-origin',credentials:'omit',
        redirect:'error',cache:'no-store'});
      if (res.status !== 200 || res.redirected || res.type !== 'basic' || res.url !== url ||
          /text\/html/i.test(res.headers.get('Content-Type') || '')) throw Error('Unexpected asset');
      data = await res.arrayBuffer();
      if (stats) {
        stats.downloaded++;
        stats.bytes+=data.byteLength;
      }
      if (/javascript|text\/css|json|svg/.test(type)) {
        data = new TextEncoder().encode(new TextDecoder().decode(data).replace(/\r\n/g,'\n'));
      }
    } finally {
      clearTimeout(timeout);
    }
  }
  if (!await valid(data,hash)) throw Error('Wrong release');
  return new Response(data,{headers:{'Content-Type':type}});
}

async function send(phase,done,stats=lastReport) {
  const windows = await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for (const client of windows) {
    if (mine(client.url)) client.postMessage({channel:'ache-offline',phase,done,total,release:RELEASE,revision,hasLines:true,stats:stats&&{...stats}});
  }
}

// The installed app may still have the previous UI. Keep the last successful
// transfer summary with this release's HTML, without adding any extra URL.
async function restoreReport(cache) {
  try {
    const info=JSON.parse((await cache.match(home)).headers.get(reportHeader));
    if(!['install','repair'].includes(info?.phase)) return;
    const {phase,reused,built,downloaded,bytes}=info;
    if([reused,built,downloaded,bytes].every(n=>Number.isSafeInteger(n)&&n>=0) &&
       reused+built+downloaded===total && built<=1) lastReport={phase,reused,built,downloaded,bytes};
  } catch { /* Older caches have no transfer summary. */ }
}

async function ensure(phase) {
  const cache = await caches.open(name);
  const check=phase==='check';
  const stats={phase,reused:0,built:0,downloaded:0,bytes:0};
  if (!lastReport) await restoreReport(cache);
  const older=[];
  if (!check) {
    for(const key of (await caches.keys()).reverse()) {
      if(key!==name && owned(key)) older.push(await caches.open(key));
    }
  }
  const queue = [...assets.keys()];
  let count = 0;
  const progress=()=>send(phase,count,stats);
  await progress();
  async function next() {
    while (queue.length) {
      const url = queue.shift();
      try {
        if (await read(cache,url).catch(()=>null)) {
          stats.reused++;
        } else {
          if (check) continue;
          // read() validates the new manifest's MIME and digest at the exact
          // URL, including for interrupted attempts and earlier releases.
          let copy;
          for(const prior of older) {
            copy=await read(prior,url).catch(()=>null);
            if (copy) break;
          }
          if(copy) {
            await cache.put(url,copy);
            stats.reused++;
          } else {
            // A heartbeat keeps r24/r30 alive without advancing the count.
            const heartbeat=url===linePack ? setInterval(()=>progress().catch(()=>{}),15000) : null;
            try { await cache.put(url,await retrieve(url,stats)); }
            finally { if (heartbeat!==null) clearInterval(heartbeat); }
          }
          if (!await read(cache,url)) continue;
        }
        count++;
        if (!check && (count%3 === 0 || count === total)) await progress();
      } catch {
        // Keep every verified file. A retry only transfers incomplete entries.
      }
    }
  }
  await Promise.all([next(),next(),next(),next()]);
  if (!check && count===total) {
    lastReport=stats;
    try {
      const entry=await read(cache,home);
      entry.headers.set(reportHeader,JSON.stringify(stats));
      await cache.put(home,entry);
    } catch { /* Transfer details never prevent offline use. */ }
  }
  return count;
}

function run(phase) {
  if (job && phase === 'repair' && job.phase === 'check') {
    return job.then(count=>count===total ? count : run('repair'));
  }
  if (!job) {
    job = ensure(phase).finally(() => {job=null;});
    job.phase=phase;
  }
  return job;
}

self.addEventListener('install',event => {
  event.waitUntil((async () => {
    const confirmed = await run('install').catch(()=>0);
    if (confirmed !== total) {
      await send('failed',confirmed);
      throw Error('Incomplete lesson pack');
    }
    // Never replace a working worker before the new pack is complete.
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event => {
  event.waitUntil((async () => {
    await self.clients.claim();
    const complete = await run('check').catch(()=>0);
    if (complete === total) {
      for (const key of await caches.keys()) {
        if (key !== name && owned(key)) {
          await caches.delete(key).catch(()=>{});
        }
      }
    }
    await send(complete===total ? 'ready' : 'failed',complete);
  })());
});

self.addEventListener('message',event => {
  const phase = event.data?.action;
  if (!mine(event.source?.url) || event.data?.channel !== 'ache-offline' || !['check','repair'].includes(phase)) return;
  event.waitUntil((async()=>{
    const done = await run(phase).catch(()=>0);
    await send(done === total ? 'ready' : 'incomplete',done);
  })());
});

async function rangeOf(response,header) {
  const data = await response.arrayBuffer();
  const size = data.byteLength;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match || (!match[1] && !match[2])) return invalid();
  const start = match[1] ? Number(match[1]) : Math.max(0,size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]),size-1) : size-1;
  if (start > end || start >= size) return invalid();
  return new Response(data.slice(start,end+1),{status:206,headers:{
    'Content-Range':`bytes ${start}-${end}/${size}`, 'Content-Length':String(end-start+1),
    'Content-Type':'audio/wav', 'Accept-Ranges':'bytes'
  }});
  function invalid() {
    return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  }
}

async function serve(request,url) {
  let cache;
  try { cache = await caches.open(name); }
  catch { return fetch(request); }
  if (url === home) {
    // Respect any live access challenge. Only a failed connection uses the
    // installed public copy. Omit all server-injected markup from storage.
    try {
      const live = await fetch(request,{cache:'no-store'});
      if (live.status!==200 || live.redirected || live.url!==request.url ||
          !live.headers.get('Content-Type')?.includes('text/html')) return live;
      const html = await live.clone().text();
      if (!html.includes('<meta name="application-name" content="阿澈旅行英语">') ||
          !html.includes('<script type="module" src="./app.js">') || /<form\b/i.test(html)) return live;
      // Keep an older complete interface usable while a new pack is installing.
      const marker = html.match(/<meta name="lesson-revision" content="([^"]+)">/);
      if (!marker || ENTRY.includes(marker[0])) return live;
      return await read(cache,home) || live;
    } catch (error) {
      const saved = await read(cache,home);
      if (!saved) throw error;
      return saved;
    }
  }
  let result = await read(cache,url);
  if (!result) {
    try {
      await cache.put(url,await retrieve(url));
      result = await read(cache,url);
    } catch { /* An incomplete pack can still use the network. */ }
  }
  if (!result && url===linePack) return new Response(null,{status:503});
  if (!result) return fetch(request);
  if (url.endsWith('.wav')) {
    const range = request.headers.get('Range');
    if (range) return rangeOf(result,range);
    result.headers.set('Accept-Ranges','bytes');
  }
  return result;
}
self.addEventListener('fetch',event => {
  const r=event.request;
  const url=mine(r.url)?home:r.url;
  if (r.method !== 'GET' || r.headers.has('Authorization') || !assets.has(url) ||
      (r.headers.has('Range') && !url.endsWith('.wav'))) return;
  event.respondWith(serve(r,url));
});
