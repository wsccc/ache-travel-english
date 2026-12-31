export function recordLocal({onStart,onFinish}) {
  let stream, recorder, timer, endTimer, active=true, stopping=false, size=0;
  const parts=[];
  const controller = { stop, cancel:()=>finish() };

  function release(device) {
    if (!device) return;
    for (const track of device.getTracks()) {
      track.onended=null;
      track.stop();
    }
  }
  function finish(message,blob) {
    if (!active) return;
    active=false;
    clearTimeout(timer);
    clearTimeout(endTimer);
    if (recorder) {
      recorder.ondataavailable=recorder.onstop=recorder.onerror=null;
      try { if (recorder.state!=='inactive') recorder.stop(); } catch {}
    }
    release(stream);
    recorder=stream=null;
    parts.length=0;
    if (message!==undefined) onFinish(message,blob);
  }
  function stop() {
    if (!active || stopping) return;
    stopping=true;
    if (!recorder) return finish('录音还没开始，允许麦克风后再试。');
    clearTimeout(timer);
    endTimer=setTimeout(()=>finish('录音未能保存到本句。'),4000);
    try {
      recorder.stop();
      release(stream);
      stream=null;
    } catch { finish('录音已中断。'); }
  }
  async function open() {
    try {
      if (!window.isSecureContext || !window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) {
        return finish('当前浏览器不支持本机录音。');
      }
      timer=setTimeout(()=>finish('等待麦克风超时。'),30000);
      const device=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
      if (!active) return release(device);
      stream=device;
      const Recorder=window.MediaRecorder;
      const mimeType=['audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus']
        .find(type=>Recorder.isTypeSupported?.(type));
      recorder=mimeType ? new Recorder(stream,{mimeType}) : new Recorder(stream);
      recorder.ondataavailable=event=>{
        if (!active || !event.data?.size) return;
        size+=event.data.size;
        if (size>5*1024*1024) return finish('录音过长，请再试一次。');
        parts.push(event.data);
      };
      recorder.onstop=()=>{
        if (!active) return;
        if (!size) return finish('没有录到声音，请再试一次。');
        const clip=new Blob(parts,{type:recorder.mimeType || parts[0].type || mimeType});
        finish(null,clip);
      };
      recorder.onerror=()=>finish('录音遇到问题。');
      for (const track of stream.getTracks()) track.onended=()=>finish('麦克风连接已中断。');
      recorder.start();
      clearTimeout(timer);
      timer=setTimeout(stop,25000);
      onStart();
    } catch(error) {
      finish(['NotAllowedError','SecurityError'].includes(error?.name) ?
        '未获麦克风权限。' : '麦克风暂不可用。');
    }
  }
  // Request access only from a user action, after the caller receives a cancel handle.
  Promise.resolve().then(()=>{ if (active) open(); });
  return controller;
}
