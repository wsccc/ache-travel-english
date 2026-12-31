import { speak, stopSpeech } from './speech.js';
import { clips } from './clips.js';

// Use only local, lesson-derived paths. A missing clip never blocks practice.
export function createPlayer({ update, report }) {
  let unit, audio, duration, failed, playing = null;
  let preferLocal=false, objectURL, pendingBlob;
  // Blob playback avoids WebKit's extra network range probes on cached WAVs.
  function attachBlob() {
    if (!pendingBlob || playing || !audio) return;
    objectURL=URL.createObjectURL(pendingBlob);
    pendingBlob=null;
    failed=false;
    audio.src=objectURL;
  }
  async function loadLocal() {
    preferLocal=true;
    const track=audio;
    if (!track || !unit || objectURL || !URL.createObjectURL) return;
    try {
      const res=await fetch('./audio/'+unit.key+'.wav',{credentials:'omit',redirect:'error'});
      if (!res.ok || res.status!==200 || !/^audio\/(x-)?wav/i.test(res.headers.get('content-type')||'')) return;
      const blob=await res.blob();
      if (track!==audio || objectURL || blob.size<44) return;
      pendingBlob=blob;
      attachBlob();
    } catch { /* Native playback and system speech remain available. */ }
  }
  const paint = (fraction = 0) => update(playing?.kind, fraction, duration);

  function stop() {
    const old = playing;
    playing = null;
    if (old) {
      clearTimeout(old.timeout);
      cancelAnimationFrame(old.frame);
      if (old.synth) stopSpeech();
    }
    if (audio) {
      audio.onended = audio.onplaying = null;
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
    objectURL=pendingBlob=null;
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
      if (playing && !playing.synth) fallback(playing);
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
      audio.onended = audio.onplaying = null;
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
    paint();
    if (!main || failed) return fallback(job);
    try {
      audio.currentTime = 0;
      audio.playbackRate = job.speed;
      audio.onended = () => done(job);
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
  return { prepare, toggle, stop, loadLocal };
}
