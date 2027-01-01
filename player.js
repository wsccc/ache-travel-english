import { speak, stopSpeech } from './speech.js';
import { clips } from './clips.js';
import { breaks } from './breaks.js';

// Built from the 36 approved WAVs. The pack is data, never executable code.
const lineDigest = 'b89723fe713a6cfbb1601c5b6aaac519a305c784809b6c9ba0c13e0b42c4c3db';
const lineKinds = ['phrase','example','alt'];

// Request media playback after input releases the device. On older WebKit
// ordinary HTML audio still works without the optional session API.
export function mediaMode(type='playback') {
  try {
    const session=navigator.audioSession;
    if (session && session.type!==type) session.type=type;
  } catch { /* Browser manages the route. */ }
}

async function unpackLines(buffer) {
  if (!buffer.byteLength || buffer.byteLength>8*1024*1024) throw Error('Size');
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer));
  if (Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==lineDigest) throw Error('Pack');
  const v=new DataView(buffer), lines=new Map();
  let offset=0;
  for (const scene of ['airport','cafe','hotel']) {
    for (let turn=0;turn<4;turn++) for (const kind of lineKinds) {
      if (v.getUint32(offset)!==0x52494646 || v.getUint32(offset+8)!==0x57415645) throw Error('WAV');
      const end=offset+8+v.getUint32(offset+4,true);
      if (end>buffer.byteLength || end-offset<44) throw Error('Length');
      const id=scene+'-'+turn+'-'+kind;
      lines.set(id,new Blob([new Uint8Array(buffer,offset,end-offset)],{type:'audio/wav'}));
      offset=end;
    }
  }
  if (offset!==buffer.byteLength) throw Error('Trailing bytes');
  return lines;
}

// All twelve bundled files are mono PCM16 WAV with a 44-byte header. Build a
// finite clip rather than seeking and racing WebKit's sparse timeupdate events.
function validWave(bytes, key) {
  if (bytes.byteLength !== 44 + Math.round(clips[key] * 24000) * 2) return false;
  const v = new DataView(bytes);
  return v.getUint32(0) === 0x52494646 && v.getUint32(8) === 0x57415645 &&
    v.getUint32(12) === 0x666d7420 && v.getUint32(16,true) === 16 &&
    v.getUint16(20,true) === 1 && v.getUint16(22,true) === 1 &&
    v.getUint32(24,true) === 24000 && v.getUint16(34,true) === 16 &&
    v.getUint32(36) === 0x64617461 && v.getUint32(40,true) === bytes.byteLength - 44;
}

export function cutWave(bytes, key, part) {
  if (!validWave(bytes,key)) throw Error('Unexpected lesson audio');
  const parts = breaks[key], rate = 24000;
  const list = part === 'all' ? parts.map((_,i) => i) : [part];
  const header = new DataView(bytes.slice(0,44));
  const chunks = [header], starts = [];
  let samples = 0;
  function gap(time) {
    const n = Math.round(time * rate);
    chunks.push(new Int16Array(n));
    samples += n;
  }
  // One gesture, one playable Blob even in a sequence. Fade only 3 ms at
  // each cut to avoid clicks. The original bytes always stay untouched.
  for (const index of list) {
    const { start, end } = parts[index];
    gap(samples ? 0.55 : 0.04);
    starts.push({ index, at:samples / rate });
    const first = Math.round(start * rate), n = Math.round(end * rate) - first;
    const data = new Int16Array(bytes,44 + first * 2,n).slice();
    const fade = Math.min(72, Math.floor(n / 2));
    for (let i=0; i<fade; i++) {
      data[i] *= i / fade;
      data[n-1-i] *= i / fade;
    }
    chunks.push(data);
    samples += n;
  }
  gap(0.06);
  header.setUint32(4,36 + samples * 2,true);
  header.setUint32(40,samples * 2,true);
  return { blob:new Blob(chunks,{type:'audio/wav'}), starts, seconds:samples/rate };
}

// Use only local, lesson-derived paths. A missing clip never blocks practice.
export function createPlayer({ update, report, lineStatus=()=>{} }) {
  let unit, audio, duration, failed, playing = null;
  let preferLocal=false, objectURL, pendingBlob, wave, loading;
  let lines, loadingLines, status='idle';
  function setStatus(value) {
    status=value;
    lineStatus(value);
  }
  // Read ahead separately from the application modules. Missing, blocked or
  // interrupted audio must never prevent the learner from finishing a turn.
  function loadLines() {
    if (lines) return Promise.resolve(true);
    if (loadingLines) return loadingLines;
    setStatus('loading');
    loadingLines=Promise.resolve().then(async()=>{
      const ctl=new AbortController();
      const timeout=setTimeout(()=>ctl.abort(),155000);
      try {
        const res=await fetch('./lines.bin',{signal:ctl.signal,mode:'same-origin',credentials:'omit',
          redirect:'error',cache:'no-store'});
        if (res.status!==200 || res.redirected || /text\/html/i.test(res.headers.get('content-type')||'') ||
            Number(res.headers.get('content-length'))>8*1024*1024) throw Error('Response');
        lines=await unpackLines(await res.arrayBuffer());
      } finally { clearTimeout(timeout); }
    }).catch(()=>{ lines=null; }).then(()=>{
      loadingLines=null;
      setStatus(lines?'ready':'failed');
      return !!lines;
    });
    return loadingLines;
  }
  // Blob playback avoids WebKit's extra network range probes on cached WAVs.
  function attachBlob() {
    if (!pendingBlob || playing || !audio) return;
    objectURL=URL.createObjectURL(pendingBlob);
    pendingBlob=null;
    failed=false;
    audio.src=objectURL;
  }
  function loadLocal() {
    preferLocal=true;
    if (!audio || !unit || !URL.createObjectURL) return Promise.resolve(false);
    if (wave) return Promise.resolve(true);
    return loading ??= fetchWave(audio,unit.key);
  }
  async function fetchWave(track,key) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(),8000);
    try {
      const res=await fetch('./audio/'+key+'.wav',{credentials:'omit',redirect:'error',signal:controller.signal});
      if (res.status!==200 || !/^audio\/(x-)?wav/i.test(res.headers.get('content-type')||'')) return false;
      const bytes=await res.arrayBuffer();
      if (track!==audio || !validWave(bytes,key)) return false;
      wave=bytes;
      pendingBlob=new Blob([bytes],{type:'audio/wav'});
      attachBlob();
      return true;
    } catch { return false; }
    finally {
      clearTimeout(timeout);
      if (track===audio) loading=null;
    }
  }
  const paint = (fraction = 0) => update(playing?.kind, fraction, duration, playing?.part, playing?.index);

  function stop() {
    const old = playing;
    playing = null;
    if (old) {
      clearTimeout(old.timeout);
      cancelAnimationFrame(old.frame);
      if (old.synth) stopSpeech();
      if (old.clip) {
        const clip=old.clip;
        clip.onplaying=clip.onended=clip.onerror=clip.onpause=null;
        clip.pause();
        clip.removeAttribute('src');
        clip.load();
        if (old.url) URL.revokeObjectURL(old.url);
      }
    }
    if (audio) {
      audio.onended = audio.onplaying = audio.onpause = null;
      audio.pause();
    }
    attachBlob();
    if (unit) paint();
  }

  function prepare(next) {
    stop();
    if (audio) {
      audio.onloadedmetadata = audio.onerror = null;
      audio.removeAttribute('src');
      audio.load();
    }
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL=pendingBlob=wave=loading=null;
    unit = next;
    audio = null;
    if (!unit) return;
    duration = clips[unit.key] || unit.turn.en.split(' ').length / 2.8;
    failed = typeof Audio !== 'function';
    paint();
    if (failed) return;
    const track = audio = new Audio();
    track.preload = 'metadata';
    track.onloadedmetadata = () => {
      if (track !== audio || !isFinite(track.duration) || !track.duration) return;
      duration = track.duration;
      if (!playing) paint();
    };
    track.onerror = () => {
      if (audio !== track) return;
      failed = true;
      if (playing?.main && !playing.synth) fallback(playing);
    };
    track.src = './audio/' + unit.key + '.wav';
    if (preferLocal) loadLocal();
  }

  function done(job, error) {
    if (job !== playing) return;
    stop();
    if (error) report(error);
  }

  function animate(job) {
    if (playing !== job || !job.main) return;
    const time = job.synth ? (performance.now() - job.begin) / 1000 * job.speed : audio.currentTime;
    paint(Math.min(1, time / duration));
    job.frame = requestAnimationFrame(() => animate(job));
  }

  function fallback(job) {
    if (playing !== job || job.synth) return;
    job.synth = true;
    clearTimeout(job.timeout);
    cancelAnimationFrame(job.frame);
    if (audio) {
      audio.onended = audio.onplaying = audio.onpause = null;
      audio.pause();
    }
    job.begin = performance.now();
    speak(job.text, job.kind === 'slow', error => done(job, error));
    animate(job);
  }

  function playLine(kind,onPlay) {
    if (!lineKinds.includes(kind)) return;
    const blob=lines?.get(unit.key+'-'+kind);
    if (!blob) {
      if (status!=='loading') loadLines();
      return report('正在准备跟读音频，请稍后再点喇叭');
    }
    const job=playing={kind};
    const fail=()=>done(job,'跟读音频播放失败，请重试或检查离线课包');
    try {
      // Nothing async before play(): retain the original Safari tap.
      mediaMode();
      const clip=job.clip=new Audio();
      job.url=URL.createObjectURL(blob);
      clip.onplaying=()=>{
        if (job!==playing || job.started) return;
        job.started=true;
        onPlay();
      };
      clip.onpause=clip.onended=()=>done(job);
      clip.onerror=fail;
      clip.src=job.url;
      clip.playbackRate=1;
      job.timeout=setTimeout(fail,18000);
      paint();
      clip.play()?.catch(fail);
    } catch { fail(); }
  }

  function toggle(kind, onPlay) {
    const same = playing?.kind === kind || (kind === 'normal' && playing?.main);
    stop();
    if (same || !unit) return;
    if (kind!=='normal' && kind!=='slow') return playLine(kind,onPlay);
    const job = playing = {
      kind, main:true, text:unit.turn.en,
      speed: kind === 'slow' ? 0.75 : 1, synth: false
    };
    onPlay();
    if (playing !== job) return;
    paint();
    if (failed) return fallback(job);
    try {
      mediaMode();
      audio.currentTime = 0;
      audio.playbackRate = job.speed;
      audio.onended = () => done(job);
      audio.onpause = () => {
        // A queued pause from an earlier tap can arrive after playback restarts.
        if (playing===job && audio.paused) done(job);
      };
      audio.onplaying = () => {
        if (playing !== job || job.synth) return;
        clearTimeout(job.timeout);
        job.timeout = setTimeout(() => done(job, '播放超时，请重试'), (duration / job.speed + 8) * 1000);
      };
      job.timeout = setTimeout(() => fallback(job), 3500);
      audio.play()?.catch(() => fallback(job));
      animate(job);
    } catch {
      fallback(job);
    }
  }
  function playPart(part, slow, started) {
    const same = playing?.kind==='part' && playing.part===part;
    stop();
    if (same || !unit) return;
    if (!wave) return report('请先备好本句原声');
    const job=playing={kind:'part',part};
    const fail=()=>done(job,'分段播放失败，请再点一次或听整句');
    try {
      const {blob,starts,seconds}=cutWave(wave,unit.key,part);
      mediaMode();
      const clip=job.clip=new Audio();
      job.url=URL.createObjectURL(blob);
      clip.src=job.url;
      clip.playbackRate=slow ? 0.75 : 1;
      job.index=starts[0].index;
      paint();
      function follow() {
        if (playing!==job) return;
        const index=starts.reduce((i,s)=>clip.currentTime>=s.at ? s.index : i,starts[0].index);
        if (job.index!==index) { job.index=index; paint(); }
        job.frame=requestAnimationFrame(follow);
      }
      clip.onplaying=()=>{
        if (playing!==job || job.started) return;
        job.started=true;
        if (starts.length>1) follow();
        started();
      };
      clip.onpause=clip.onended=()=>done(job);
      clip.onerror=fail;
      job.timeout=setTimeout(fail,(seconds/clip.playbackRate + 5)*1000);
      clip.play()?.catch(fail);
    } catch { fail(); }
  }
  return { prepare, toggle, stop, loadLocal, playPart, partsReady:()=>!!wave,
    loadLines, lineState:()=>status };
}
