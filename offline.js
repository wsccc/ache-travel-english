export function connectPack(show, onReady) {
  const api = navigator.serviceWorker;
  let reg, timer, verified = false, started = false, installing = null;
  let problem = false, checking = false, retryOnReturn = false, currentVersion;
  const scope = new URL('./', window.location.href).href;
  const worker = new URL('sw.js',scope).href;
  const ours = item => item?.scriptURL === worker;

  function paint(label,detail,busy=false,ready=false,action='重新检查') {
    clearTimeout(timer);
    checking=busy;
    if (busy) timer=setTimeout(failed,45000);
    show({label,detail,busy,ready,action});
  }
  function failed() {
    installing=null;
    problem=true;
    retryOnReturn=true;
    if (verified) {
      paint('更新未完成','当前课包仍可离线练习。联网后可重试更新。',false,true,'重试更新');
    } else {
      paint('离线未备齐','请联网重试，并保持页面打开。若多次失败，请确认浏览器允许本站存储数据。',false,false,'重试下载');
    }
  }
  function request(action) {
    const controller = api.controller;
    if (!ours(controller)) return false;
    controller.postMessage({channel:'ache-offline',action});
    return true;
  }
  function observe(candidate) {
    if (!candidate || !ours(candidate)) return;
    installing=candidate;
    paint(verified?'正在更新':'准备离线课包','约 3 MB，下载时可以继续练习。',true);
    candidate.addEventListener('statechange',()=>{
      if (candidate.state==='redundant' && installing===candidate) failed();
    });
  }
  function check() {
    try {
      if (request('check')) {
        paint('检查离线课包','正在逐项核对课程、图片和 12 段原声。',true);
      } else failed();
    } catch { failed(); }
  }
  function message(event) {
    const data=event.data;
    if (!ours(event.source) || data?.channel!=='ache-offline') return;
    const {phase,done,total,release}=data;
    if (phase==='install') {
      installing=event.source;
      paint(`${verified?'更新':'离线准备'} ${done}/${total}`,'正在保存课程和原声。请保持此页打开。',true);
      return;
    }
    if (phase==='failed') return failed();
    if (event.source!==api.controller || (installing && installing!==event.source)) return;
    if (phase==='repair') {
      paint(`补齐课包 ${done}/${total}`,'只会补齐缺失或损坏的资源。',true);
    } else if (phase==='incomplete') {
      verified=false;
      if (started && !problem && navigator.onLine!==false) {
        problem=true;
        paint('补齐离线课包','正在修复缺失的资源。',true);
        request('repair');
      } else failed();
    } else if (phase==='ready' && total>0 && done===total) {
      installing=null;
      const changed=currentVersion && currentVersion!==release;
      const first=!verified;
      currentVersion=release;
      verified=true;
      retryOnReturn=false;
      problem=false;
      const standalone=window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone;
      paint('离线可用',`${standalone?'主屏幕应用':'当前浏览器'}已核对 ${total} 项资源，3 幕和 12 段原声均已保存。${changed?'重新打开即可使用新版。':''}`,false,true,'检查课包与更新');
      if (first||changed) onReady();
    }
  }
  async function start(manual=false) {
    if (!api || !window.isSecureContext) {
      paint('仅在线','当前环境无法保存离线课包。请用系统浏览器打开 HTTPS 网址。',false,false,'重新检查');
      return;
    }
    if (checking) return;
    problem=false;
    started=true;
    paint('检查离线课包','首次准备约 3 MB，联网时请保持页面打开。',true);
    try {
      const existing = await api.getRegistration(scope);
      if (existing?.scope===scope && ours(existing.active) && ours(api.controller)) {
        reg=existing;
      } else {
        reg=await api.register(worker,{scope,updateViaCache:'none'});
      }
      reg.onupdatefound=()=>observe(reg.installing);
      if (reg.installing || reg.waiting) {
        observe(reg.installing||reg.waiting);
        return;
      }
      if (ours(api.controller)) {
        check();
        if (navigator.onLine!==false) {
          try { await reg.update(); }
          catch { if (manual && verified) failed(); }
        }
      } else if (reg.active?.state==='activated') {
        paint('重新打开检查','请重新打开此页面，检查离线课包是否已接管。',false,false,'重新打开');
      }
    } catch { failed(); }
  }
  if (api) {
    api.addEventListener('message',message);
    api.addEventListener('controllerchange',()=>{
      if (ours(api.controller)) {
        installing=null;
        problem=false;
        check();
      }
    });
    window.addEventListener('online',()=>{ if (retryOnReturn && !checking) start(); });
    window.addEventListener('pageshow',e=>{ if (e.persisted && !checking) start(); });
    document.addEventListener('visibilitychange',()=>{
      if (!document.hidden && !checking && ours(api.controller)) check();
    });
  }
  start();
  return () => start(true);
}
