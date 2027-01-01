import { speak, stopSpeech } from './speech.js';
import { clips } from './clips.js';
import { breaks } from './breaks.js';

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
export function createPlayer({ update, report }) {
  let unit, audio, duration, failed, playing = null;
  let preferLocal=false, objectURL, pendingBlob, wave, loading;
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
        URL.revokeObjectURL(old.url);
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

  function toggle(kind, onPlay) {
    const same = playing?.kind === kind || (kind === 'normal' && playing?.main);
    stop();
    if (same || !unit) return;
    const main = kind === 'normal' || kind === 'slow';
    const job = playing = {
      kind, main, text: main ? unit.turn.en : unit.turn[kind],
      speed: kind === 'slow' ? 0.75 : 1, synth: false
    };
    onPlay();
    if (playing !== job) return;
    paint();
    if (!main || failed) return fallback(job);
    try {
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
  return { prepare, toggle, stop, loadLocal, playPart, partsReady:()=>!!wave };
}
