import { allowedHere, audience, clipFormat, deliver, deliverClip, exchange, localDay, maxClip, newID, normalizeCode, tokenOK, wireEvent } from './sync-api.js';
import { openQueue } from './sync-store.js';

const permitKey = 'ache.travel.english.sync.permit.v1';
const revokedKey = 'ache.travel.english.sync.revoked.v1';
const channelName = 'ache.travel.english.sync.change.v1';
const hardStop = ['unauthorized','invalid','conflict'];
const leaseMs = 25000;
const maxPendingBytes = 8 * maxClip;
const disabled = {mode:'disabled',count:0};
const off = {mode:'off',count:0};
const revoked = {mode:'revoked',count:0};
const volatile = {mode:'volatile',count:0};
const stopWarning = '本页已停发，未能保存设置。请先断网，恢复存储后再清除配对。';

function project(entry) {
  if (typeof entry?.key !== 'string' || !/^(airport|cafe|hotel)-[0-3]$/.test(entry.key) ||
      !Number.isSafeInteger(entry.at) || !Number.isSafeInteger(entry.ms) || entry.ms < 0) return null;
  const [lesson,turn] = entry.key.split('-');
  return wireEvent({id:newID(),lesson,turn:Number(turn),rating:entry.rating,
    day:localDay(new Date(entry.at)),seconds:Math.min(86400,Math.round(entry.ms/1000)),
    plays:entry.plays,slow:entry.slow,hints:entry.hints,translations:entry.translations});
}

export function connectSync(update,report) {
  // A local non-secret switch can invalidate the entire queue synchronously,
  // including if the screen closes before IndexedDB has finished deleting it.
  let configured = allowedHere(), available = false, tx, channel;
  try {
    available = configured && !!window.indexedDB && !!window.crypto?.getRandomValues &&
      typeof AbortController === 'function' && !!window.localStorage;
    if (available) {
      tx = openQueue(window.indexedDB);
      try { channel = new window.BroadcastChannel(channelName); } catch { /* storage events and leases remain */ }
    }
  } catch { available = false; }
  const idle = configured ? (available ? off : {mode:'storage',count:0}) : disabled;
  let info = idle, timer, pairController, sending, running, requested = false, force = false;
  let sleeping = false, uploading, arm = null, clearing = false;
  let revoking = false, localBlock = false, temporary = false;
  const permit = () => window.localStorage.getItem(permitKey);
  const denied = () => temporary || localBlock || window.localStorage.getItem(revokedKey)==='1';
  function broadcast(message='changed') {
    try {
      if (channel) channel.postMessage(message);
      else {
        // The key carries no data and is removed immediately. Older Safari
        // tabs without BroadcastChannel can still observe revocation.
        window.localStorage.setItem(channelName,'changed');
        window.localStorage.removeItem(channelName);
      }
    } catch { /* Each send still has to acquire a valid IndexedDB lease. */ }
  }
  function paint(next) {
    if (temporary) next=volatile;
    else if (localBlock) next=revoked;
    if (!next.recording) arm = null;
    info = next;
    update(next);
  }
  function storageFault() {
    clearTimeout(timer);
    paint({mode:'storage',count:0});
  }
  function valid(m) {
    return !m.halted && !denied() && !!m.session && m.session === permit() && m.audience === audience && tokenOK(m.token);
  }
  function changed() {
    broadcast();
    return wake();
  }
  function online() { return navigator.onLine !== false; }
  function wait(ms) {
    clearTimeout(timer);
    if (!sleeping && online()) timer = setTimeout(() => wake(),Math.max(100,ms));
  }
  function abort() {
    clearTimeout(timer);
    uploading?.abort();
    sending?.abort();
    pairController?.abort();
  }

  async function pair(raw,consent,includeClips=false) {
    if (!available || consent !== true || pairController || sleeping || clearing || revoking || !online()) return 'disabled';
    const code = normalizeCode(raw);
    if (!code) return 'invalid';
    const controller = pairController = new AbortController();
    try {
      const session = newID();
      const reserved = await tx((m,q) => {
        if (controller.signal.aborted || m.halted || denied() || valid(m) ||
            (m.ticket && m.until > Date.now() && m.ticket === permit())) return false;
        // Never reuse credentials, queued rows or statistics from a former pairing.
        q.reset();
        window.localStorage.setItem(permitKey,session);
        q.put({ticket:session,until:Date.now()+leaseMs});
        return true;
      });
      if (!reserved || controller.signal.aborted || permit() !== session) return 'busy';
      const result = await exchange(code,controller);
      const outcome = await tx((m,q) => {
        if (m.ticket !== session || permit() !== session) return 'cancelled';
        if (!result.token || controller.signal.aborted) {
          q.reset();
          window.localStorage.removeItem(permitKey);
          return result.error || 'cancelled';
        }
        q.put({session,audience,token:result.token,paused:false,latest:0,
          clipKey:includeClips === true ? newID() : null,clipBytes:0});
        return 'ok';
      });
      return outcome;
    } catch { storageFault(); return 'storage'; }
    finally { pairController = null; await changed(); }
  }

  // Only invoked by the completion button. No journal reader, old-record import
  // or periodic scan exists in the sync path.
  async function completed(entry,recording) {
    if (!available || clearing || revoking || localBlock || temporary) return;
    try {
      const session = permit();
      if (!session) return;
      const row = project(entry);
      const store = withClip => tx((m,q) => {
        if (!valid(m) || m.session !== session || m.paused || m.error === 'unauthorized') return false;
        if (!row) throw new Error('invalid statistics');
        q.push(row);
        if (!withClip || !m.clipKey || m.clipKey!==recording?.key || recording.unit!==entry.key ||
            hardStop.includes(m.clip?.error)) return 'stats';
        const blob = recording.blob;
        if (!clipFormat(blob)) return 'format';
        const size = (m.clipBytes || 0) + blob.size;
        if (q.clips >= 32 || size > maxPendingBytes) return 'full';
        q.addClip({id:row.id,blob});
        q.put({...m,clipBytes:size});
        return 'audio';
      });
      // A Blob clone or quota failure rolls back both writes. Retry statistics
      // alone with the same id so a recording can never block the journal.
      let added;
      try { added = await store(!!recording); }
      catch (error) {
        if (!recording) throw error;
        added = await store(false);
        if (added) report('录音未能保存到队列，本次只同步统计');
      }
      if (added==='audio' && !online()) report('离线中，统计和录音已留待联网发送');
      if (added==='stats' && !online() && info.mode!=='waiting') report('离线中，统计会在联网后补传');
      if (added==='format') report('录音超过 1 MB 或格式不支持，本次只同步统计');
      if (added==='full') report('待发录音已满，本次只同步统计');
      if (added) changed();
    } catch {
      storageFault();
      report('本次统计未加入同步，请保留本机档案');
    }
  }

  function claim(m,q,manual) {
    if (m.halted) return {status:revoked};
    if (!valid(m)) return {status:off};
    const recording = !!m.clipKey && !m.paused && !hardStop.includes(m.error) && !hardStop.includes(m.clip?.error);
    const status = {mode:'on',count:q.count,latest:m.latest || 0,clips:q.clips,
      enabled:!!m.clipKey,recording,clipError:m.clip?.error || '',clipBusy:!!m.clip?.lease};
    const armed = recording ? m.clipKey : null;
    if (m.paused) return {status:{...status,mode:'paused'}};
    if (hardStop.includes(m.error)) return {status:{...status,mode:m.error}};
    if (!q.count && !q.clips) return {status,armed};
    if (!online() || sleeping || document.hidden) return {status:{...status,mode:'waiting'},armed};
    // Each recording was atomically stored alongside its event. Pending rows
    // are removed only on matching statistical ACK, never on a rejection.
    if (!q.count) {
      if (!recording || uploading) return {status,armed};
      const now=Date.now(), c=m.clip || {};
      if (c.lease && c.until>now && c.until<=now+leaseMs) return {status,armed,after:c.until-now+50};
      if ((!manual || c.error==='limit') && c.retryAt>now && c.retryAt<=now+900000) {
        return {status,armed,after:c.retryAt-now};
      }
      const lease = newID();
      q.put({...m,clip:{...c,lease,until:now+leaseMs}});
      status.clipBusy = true;
      return {status,armed,sound:{lease,session:m.session,token:m.token,key:armed,row:q.recording}};
    }
    const now = Date.now();
    if (m.lease && m.until > now && m.until <= now+leaseMs) {
      return {status:{...status,mode:'sending'},armed,after:m.until-now+50};
    }
    if ((!manual || m.error === 'limit') && m.retryAt > now && m.retryAt <= now+900000) {
      return {status:{...status,mode:m.error==='limit'?'limit':'retry'},armed,after:m.retryAt-now};
    }
    const lease = newID();
    q.put({...m,lease,until:now+leaseMs});
    return {status:{...status,mode:'sending'},armed,work:{lease,session:m.session,token:m.token,row:q.first}};
  }

  function retryState(previous,error) {
    if (error==='cancelled') return {};
    const failures = Math.min((previous?.failures || 0)+1,9);
    const delay = error === 'limit' ? 900000 : Math.min(300000,3000*2**(failures-1));
    return {error,failures,retryAt:Date.now()+delay};
  }
  async function sendSound(work) {
    const controller = uploading = new AbortController();
    try {
      const allowed = () => !denied() && !clearing && !revoking && permit()===work.session &&
        !sleeping && !document.hidden && online();
      const result = !allowed() ? 'cancelled' : await deliverClip(work.row,work.token,controller,allowed);
      const modified = await tx((m,q) => {
        if (!valid(m) || m.paused || m.clipKey!==work.key || m.clip?.lease!==work.lease ||
            m.session!==work.session || q.recording?.id!==work.row?.id) return false;
        if (result==='ok') {
          q.dropClip();
          q.put({...m,clip:null,clipBytes:Math.max(0,m.clipBytes-work.row.blob.size)});
        } else q.put({...m,clip:retryState(m.clip,result)});
        return true;
      });
      if (modified) {
        if (result==='limit') report('录音同步已达上限，稍后自动重试');
        if (result==='unauthorized') report('录音同步授权失效，请检查配对');
        if (result==='invalid' || result==='conflict') report('录音未获确认，请查看统计同步');
        broadcast();
      }
    } catch { storageFault(); }
    finally { uploading=null; wake(); }
  }
  async function step(manual) {
    clearTimeout(timer);
    if (revoking) return;
    if (denied()) return paint(revoked);
    if (clearing || !permit()) return paint(off);
    const {status,work,sound,after,armed} = await tx((m,q) => claim(m,q,manual));
    if (revoking) return;
    if (denied()) return paint(revoked);
    if (clearing || !permit()) return paint(off);
    arm = armed || null;
    paint(status);
    if (after) wait(after);
    if (sound) sendSound(sound);
    if (!work) return;
    const controller = sending = new AbortController();
    let result;
    try {
      if (denied() || permit() !== work.session || sleeping || document.hidden || !online()) result = 'cancelled';
      else result = await deliver(work.row,work.token,controller);
    } finally {
      sending = null;
    }
    // A late acknowledgement must never remove another tab's new queue head.
    const modified = await tx((m,q) => {
      if (!valid(m) || m.paused || m.lease !== work.lease || m.session !== work.session ||
          q.first?.id !== work.row?.id) return false;
      const next = {...m,lease:null,until:0,error:null,retryAt:0,failures:0};
      if (result === 'ok') {
        q.shift();
        next.latest = Date.now();
      } else Object.assign(next,retryState(m,result));
      q.put(next);
      return true;
    });
    if (modified) {
      if (result==='unauthorized') report('同步授权失效，请先导出档案并检查配对');
      if (result==='limit') report('统计同步已达上限，稍后自动重试');
      broadcast();
    }
    requested = true;
  }
  function wake(manual=false) {
    if (!available || sleeping) return Promise.resolve();
    requested = true;
    force ||= manual;
    if (!running) {
      running = (async () => {
        try {
          while (requested && !sleeping) {
            const manual = force;
            requested = force = false;
            await step(manual);
          }
        } catch { storageFault(); }
        finally { running = null; }
      })();
    }
    return running;
  }

  // A failed privacy change must never fall back to the last stored grant.
  // Check the two storage mechanisms separately, including a fresh read after
  // the IndexedDB commit. Neither the fallback nor its readback uses permit().
  async function failClosed(kind) {
    temporary=true;
    abort();
    arm=null;
    broadcast('hold');
    let durable=false;
    try { window.localStorage.removeItem(permitKey); } catch {}
    try {
      window.localStorage.setItem(revokedKey,'1');
      durable=window.localStorage.getItem(revokedKey)==='1';
    } catch {}
    if (!durable) {
      try {
        if (!tx) tx=openQueue(window.indexedDB);
        await tx((m,q)=>{
          if (kind==='forget') q.reset();
          else if (kind==='clips') q.clearClips();
          // No old token, pairing ticket, or lease survives this replacement.
          q.put({halted:true,paused:true});
        });
        durable=await tx((m,q)=>m.halted===true && m.paused===true && !m.token && !m.session &&
          (kind==='pause' || !q.clips) && (kind!=='forget' || !q.count));
      } catch { /* No confirmed persistent change. Keep every live sender stopped. */ }
    }
    temporary=!durable;
    localBlock=durable;
    if (durable) broadcast('revoked');
    paint(durable?revoked:volatile);
    report(durable?'已停发，请清除本机配对后再配对。':stopWarning);
  }

  // Switch the generation synchronously before any asynchronous work. The
  // old device record becomes unusable on every tab, including after a crash.
  // Only a committed update with the new generation can restore permission.
  async function restrict(kind) {
    if (!available || revoking || clearing) return;
    revoking=true;
    arm=null;
    abort();
    let previous, replacement;
    try {
      previous=permit();
      if (!previous || denied()) return;
      replacement=newID();
      window.localStorage.setItem(permitKey,replacement);
      if (permit()!==replacement) throw new Error('permit unavailable');
      broadcast();
      const applied=await tx((m,q)=>{
        if (permit()!==replacement || m.session!==previous || m.audience!==audience ||
            !tokenOK(m.token) || denied()) return false;
        const next={...m,session:replacement,lease:null,until:0};
        if (kind==='pause') {
          next.paused=true;
          next.clipKey=m.clipKey?newID():null;
          next.clip={...m.clip,lease:null,until:0};
        } else {
          q.clearClips();
          next.clipKey=null;
          next.clip=null;
          next.clipBytes=0;
        }
        q.put(next);
        return true;
      });
      if (!applied && permit()===replacement) throw new Error('permit changed');
    } catch {
      await failClosed(kind);
    } finally {
      revoking=false;
      await changed();
    }
  }
  async function pause(value) {
    if (!available) return;
    if (value) return restrict('pause');
    try {
      await tx((m,q) => {
        if (valid(m) && m.paused) q.put({...m,paused:false});
      });
      await changed();
    } catch { storageFault(); }
  }
  async function clips(value) {
    if (!available) return;
    if (!value) return restrict('clips');
    try {
      await tx((m,q) => {
        if (valid(m) && !m.clipKey && value===true) q.put({...m,clipKey:newID(),clip:null,clipBytes:0});
      });
      await changed();
    } catch { storageFault(); }
  }
  async function forget() {
    clearing = true;
    abort();
    let marked = false, removed = false;
    try {
      marked = !!window.localStorage?.getItem(permitKey) || !!window.localStorage?.getItem(revokedKey);
      window.localStorage?.removeItem(permitKey);
      removed = true;
    } catch { marked = true; }
    paint(idle);
    broadcast();
    try {
      if (!available && !marked) return true;
      if (!tx) tx = openQueue(window.indexedDB);
      await tx((m,q) => {
        if (!removed || !permit()) q.reset();
      });
      if (removed) window.localStorage.removeItem(revokedKey);
      temporary=localBlock=false;
      paint(idle);
      broadcast();
      return true;
    } catch {
      // If removal already succeeded, the remaining rows have no valid
      // permit. A later explicit pairing clears them before accepting a code.
      if (removed) storageFault();
      else await failClosed('forget');
      return false;
    }
    finally { clearing = false; }
  }

  if (available) {
    const resume = () => { sleeping = false; wake(); };
    const suspend = () => { sleeping = true; abort(); };
    const refresh = () => {
      if (sending || uploading) {
        const a=sending,b=uploading,previous=arm;
        tx(m => ({stop:!valid(m) || m.paused,voice:m.clipKey!==previous})).then(({stop,voice}) => {
          if (stop) a?.abort();
          if (stop || voice) b?.abort();
        },storageFault);
      }
      wake();
    };
    if (channel) channel.onmessage = event => {
      if (event.data==='hold' || event.data==='revoked') {
        abort();
        temporary=event.data==='hold';
        localBlock=!temporary;
        paint(temporary?volatile:revoked);
      } else refresh();
    };
    window.addEventListener('storage',e => {
      if (e.key === null || e.key === permitKey || e.key === revokedKey) {
        if (e.key===revokedKey && e.newValue===null) localBlock=false;
        arm=null;
        abort();
        wake();
      }
      else if (e.key === channelName && e.newValue !== null) refresh();
    });
    window.addEventListener('online',() => wake(true));
    window.addEventListener('offline',() => { sending?.abort(); uploading?.abort(); wake(); });
    window.addEventListener('pagehide',suspend);
    window.addEventListener('pageshow',resume);
    document.addEventListener('visibilitychange',() => {
      if (!document.hidden) resume();
    });
    wake();
  }
  return {status:() => info, pair, completed, pause, clips, arm:() => arm, forget, retry:() => wake(true),
    refresh:() => wake(), cancelPair:() => pairController?.abort()};
}
