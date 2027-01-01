export function connectPack(show, onReady) {
  const api = navigator.serviceWorker;
  let reg, timer, verified = false, started = false, installing = null;
  let problem = false, checking = false, retryOnReturn = false, currentVersion;
  const scope = new URL('./', window.location.href).href;
  const worker = new URL('sw.js',scope).href;
  const ours = item => item?.scriptURL === worker;

  function transfer(stats,done=false) {
    if(!stats || !['install','repair'].includes(stats.phase)) return '';
    const size=stats.bytes>=1000000?(stats.bytes/1000000).toFixed(2)+' MB':
      stats.bytes>=1000?(stats.bytes/1000).toFixed(1)+' kB':stats.bytes+' B';
    const label=done?(stats.phase==='install'?'上次准备课包':'上次补齐'):'本次';
    return label+'复用 '+stats.reused+' 项，下载 '+stats.downloaded+' 项（文件内容 '+size+'）'+
      (stats.built?'，本地生成首页':'')+'。';
  }

  function paint(label,detail,busy=false,ready=false,action='重新检查') {
    clearTimeout(timer);
    checking=busy;
    if (busy) timer=setTimeout(failed,180000);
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
    paint(verified?'正在更新':'准备离线课包','完整课包约 7.1 MB，先核对本机文件，只下载缺少或有变化的内容。',true);
    candidate.addEventListener('statechange',()=>{
      if (candidate.state==='redundant' && installing===candidate) failed();
    });
  }
  function check() {
    try {
      if (request('check')) {
        paint('检查离线课包','正在核对课程、图片、12 段原声和 36 段跟读音频。',true);
      } else failed();
    } catch { failed(); }
  }
  function message(event) {
    const data=event.data;
    if (!ours(event.source) || data?.channel!=='ache-offline') return;
    const {phase,done,total,release}=data;
    if (phase==='install') {
      installing=event.source;
      paint(`核对 ${done}/${total}`,transfer(data.stats)+'请保持此页打开，可以继续练习。',true);
      return;
    }
    if (phase==='failed') return failed();
    if (event.source!==api.controller || (installing && installing!==event.source)) return;
    if (phase==='repair') {
      paint(`核对 ${done}/${total}`,transfer(data.stats)+'只补齐缺失或损坏的资源。',true);
    } else if (phase==='incomplete') {
      verified=false;
      if (started && !problem && navigator.onLine!==false) {
        problem=true;
        paint('补齐离线课包','正在修复缺失的资源。',true);
        request('repair');
      } else failed();
    } else if (phase==='ready' && total>0 && done===total) {
      installing=null;
      const changed=!!currentVersion && currentVersion!==release;
      const first=!verified;
      currentVersion=release;
      verified=true;
      retryOnReturn=false;
      problem=false;
      const standalone=window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone;
      const revision=document.querySelector?.('meta[name="lesson-revision"]')?.content;
      const reopen=!!(revision && data.revision && data.revision!==revision) || changed;
      const recordings=data.hasLines?'12 段原声和 36 段跟读音频':'12 段原声';
      paint('离线可用',`${standalone?'主屏幕应用':'当前浏览器'}已核对 ${total} 项资源，3 幕、${recordings}均已保存。${transfer(data.stats,true)}${reopen?'重新打开即可使用新版。':''}`,false,true,reopen?'重新打开':'检查课包与更新');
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
    paint('检查离线课包','首次准备约 7.1 MB，联网时请保持页面打开。',true);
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
