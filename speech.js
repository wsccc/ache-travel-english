const browser = typeof window === 'undefined' ? globalThis : window;
let preferredVoice = null;
let currentSpeech = null;
let currentDictation = null;

// SpeechSynthesisVoice 没有性别字段，只能按常见系统声线名优选。
function refreshVoice() {
  preferredVoice = null;
  try {
    let best = -1;
    for (const voice of browser.speechSynthesis.getVoices()) {
      if (!/^en[-_]US(?:[-_]|$)/i.test(voice.lang)) continue;
      const name = voice.name || '';
      let score = voice.localService === false ? 0 : 16;
      if (/\b(samantha|ava|allison|zoe|susan|victoria|joelle|zira|jenny|aria|michelle|female|google us english)\b/i.test(name)) score += 8;
      if (/premium|enhanced|natural|优质|增强/i.test(name)) score += 4;
      if (voice.default) score += 1;
      if (score > best) {
        best = score;
        preferredVoice = voice;
      }
    }
  } catch {
    // 部分浏览器允许朗读，但不提供声线列表。
  }
}

// 预热列表。首次点击时即使列表仍为空，也在用户手势内直接朗读。
try {
  browser.speechSynthesis?.addEventListener?.('voiceschanged', refreshVoice);
  refreshVoice();
} catch {
  // 浏览器可能禁用整个朗读接口。
}

export function stopSpeech() {
  currentSpeech?.cancel();
}

export function speak(text, slow = false, onDone = () => {}) {
  stopSpeech();
  let synth, utterance, timer;
  const session = { cancel: () => finish(undefined, true) };
  currentSpeech = session;

  function finish(error, cancel = false) {
    if (currentSpeech !== session) return;
    currentSpeech = null;
    clearTimeout(timer);
    if (utterance) {
      utterance.onend = utterance.onerror = null;
      // cancel() 可能同步派发旧事件，先清除当前会话。
      if (cancel) {
        try { synth.cancel(); } catch { /* 已停止 */ }
      }
    }
    if (error !== undefined) onDone(error);
  }

  const fail = message => Promise.resolve().then(() => finish(message, true));
  try {
    const line = String(text ?? '').trim();
    synth = browser.speechSynthesis;
    if (!line) {
      fail('没有可朗读的内容');
      return;
    }
    if (!synth?.speak || typeof browser.SpeechSynthesisUtterance !== 'function') {
      fail('当前浏览器不支持朗读');
      return;
    }
    utterance = new browser.SpeechSynthesisUtterance(line);
    utterance.lang = 'en-US';
    utterance.rate = slow ? 0.72 : 1;
    if (!preferredVoice) refreshVoice();
    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.onend = () => finish(null);
    utterance.onerror = event => {
      const message = {
        'not-allowed': '请点按按钮重试朗读',
        'language-unavailable': '请检查系统英语语音包',
        'voice-unavailable': '当前声线不可用，请重试',
        'audio-busy': '音频设备正忙，请稍后重试',
        'network': '语音服务不可用，请检查网络',
      }[event.error];
      finish(message || '朗读失败，请重试');
    };
    const limit = 10000 + line.length * 150 / utterance.rate;
    timer = setTimeout(() => finish('朗读超时，请重试', true), limit);
    if (synth.paused) synth.resume();
    synth.speak(utterance);
  } catch {
    fail('无法启动朗读，请重试');
  }
}

function recognitionAPI() {
  try {
    if (!browser.isSecureContext) return null;
    const api = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    return typeof api === 'function' ? api : null;
  } catch {
    return null;
  }
}

export function canDictate() {
  return !!recognitionAPI();
}

function recognitionError(code) {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
    case 'NotAllowedError':
    case 'SecurityError': return '未获麦克风或听写权限';
    case 'audio-capture':
    case 'NotFoundError': return '麦克风不可用';
    case 'network': return '听写服务连接失败';
    case 'no-speech': return '没听清';
    case 'language-not-supported': return '系统不支持英语听写';
    case 'InvalidStateError': return '听写正忙';
    case 'aborted': return '听写已中断';
    default: return '听写失败';
  }
}

export function dictate({ onText = () => {}, onEnd = () => {} } = {}) {
  currentDictation?.cancel();
  const session = { stop, cancel };
  currentDictation = session;
  let engine, timer;
  let started = false;
  let stopping = false;
  let latest = '';

  function finish(error, abort = false) {
    if (currentDictation !== session) return;
    currentDictation = null;
    clearTimeout(timer);
    if (engine) {
      engine.onstart = engine.onresult = engine.onnomatch = null;
      engine.onerror = engine.onend = null;
      if (abort) {
        try { engine.abort(); } catch {
          try { engine.stop(); } catch { /* 已停止 */ }
        }
      }
    }
    if (error !== undefined) onEnd(error ? error + '，可改用键盘' : null);
  }

  function cancel() {
    finish(undefined, true);
  }

  function requestFinal() {
    try { engine.stop(); } catch {
      finish('无法结束听写', true);
    }
  }

  function stop() {
    if (currentDictation !== session || stopping || !engine) return;
    stopping = true;
    clearTimeout(timer);
    timer = setTimeout(() => finish('听写超时', true), 7000);
    // 手指可能早于麦克风启动就松开。等 onstart 再请求最终结果。
    if (started) requestFinal();
  }

  // 即使启动立即失败，也让调用方先拿到可取消的句柄。
  const fail = message => Promise.resolve().then(() => finish(message, true));
  const Recognition = recognitionAPI();
  if (!Recognition) {
    fail(browser.isSecureContext ? '当前浏览器不支持听写' : '听写需安全连接');
    return session;
  }
  stopSpeech();
  try {
    engine = new Recognition();
    engine.lang = 'en-US';
    engine.continuous = false;
    engine.interimResults = true;
    engine.maxAlternatives = 1;
    engine.onstart = () => {
      if (currentDictation !== session || started) return;
      started = true;
      if (stopping) {
        requestFinal();
      } else {
        clearTimeout(timer);
        timer = setTimeout(stop, 45000);
      }
    };
    engine.onresult = event => {
      if (currentDictation !== session) return;
      // results 包含此前的最终片段和本次修订的中间片段。
      const parts = Array.from(event.results, result => result[0]?.transcript.trim());
      const text = parts.filter(Boolean).join(' ');
      if (text !== latest) {
        latest = text;
        onText(text);
      }
    };
    engine.onnomatch = () => finish('没听清', true);
    engine.onerror = event => finish(recognitionError(event.error));
    engine.onend = () => finish(latest ? null : '没听清');
    timer = setTimeout(() => finish('听写启动超时', true), 20000);
    engine.start();
  } catch (error) {
    fail(recognitionError(error?.name));
  }
  return session;
}
