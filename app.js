import { lessons } from './lessons.js';
import { connectPack } from './offline.js';
import { recordLocal } from './recorder.js';
import { dictate, canDictate } from './speech.js';
import { createPlayer } from './player.js';
import { storeKey, fresh, restore, units, current, attempt, ratings, advance, leaveReview, startReview, summary, journal } from './practice.js';
import * as view from './views.js';

const $ = id => document.getElementById(id);
const { icon } = view;
const sheet = $('sheet'), modal = $('modal'), listening = $('listening');
const mic = $('mic'), toast = $('toast');
let state, storageOK = true, toastTimer;
let unit, page = '', reveal = true, translated = false;
let draft = '', rating = null, level = 0, historyLimit = 12, taskBack = '';
let activeSince = null;
const practicePages = ['', 'task', 'keys', 'compare', 'replay'];

function notify(message) {
  const parent = sheet.open ? sheet : document.body;
  parent.append(toast);
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
}
try {
  state = restore(localStorage.getItem(storeKey));
} catch {
  state = fresh();
  storageOK = false;
  notify('无法读取进度，当前练习暂存在本页');
}
function save() {
  if (!storageOK) return;
  try {
    localStorage.setItem(storeKey, JSON.stringify(state));
  } catch {
    storageOK = false;
    notify('本机存储不可用，请在离开前导出档案');
  }
}
function pauseClock() {
  if (activeSince === null) return;
  const entry = attempt(state);
  if (entry) entry.ms += Math.max(0, Math.round(performance.now() - activeSince));
  activeSince = null;
}
function resumeClock() {
  if (activeSince === null && unit && !document.hidden && practicePages.includes(page)) {
    activeSince = performance.now();
  }
}
function track(...fields) {
  pauseClock();
  const entry = attempt(state);
  if (entry) for (const name of fields) entry[name]++;
  save();
  resumeClock();
}

$('route').innerHTML = icon('ChevronLeft');
$('city').innerHTML = icon('MapPin') + '洛杉矶 · 第 1 天';
$('menu').innerHTML = icon('Ellipsis');
$('info').innerHTML = icon('Info');
$('archive').innerHTML = icon('NotebookText') + '练习档案';
$('slow').innerHTML = icon('Turtle') + '慢速';
$('keyboard').innerHTML = icon('Keyboard');
mic.innerHTML = icon('Mic') + '按住录音';
document.querySelector('.soundpulse').innerHTML = icon('Mic');
const bars = [13,20,29,46,34,25,56,44,74,100,76,52,39,27,25,13,12,12,23,37,28,14,21,31,15,13,24,36,45,32,28,25,21,13,11,10,17,25,34,39,36,17,24,32,25,20,13];
$('wave').innerHTML = bars.map(h => `<i style="height:${h}%"></i>`).join('');
let lastKind, lastBar = -1;
const player = createPlayer({
  report: notify,
  update(kind, fraction, seconds) {
    const playing = kind === 'normal' || kind === 'slow';
    if (lastKind !== kind || !$('playicon').children.length) {
      $('playicon').innerHTML = icon(playing ? 'Square' : 'Play');
      $('playbar').setAttribute('aria-label', playing ? '停止播放' : '播放英文');
      $('slow').classList.toggle('playing', kind === 'slow');
      $('slow').setAttribute('aria-pressed', String(kind === 'slow'));
      modal.querySelectorAll('.listenline').forEach(btn => {
        const on = kind === btn.dataset.value;
        btn.classList.toggle('playing', on);
        btn.querySelector('svg').outerHTML = icon(on ? 'CircleStop' : 'Volume2');
      });
      lastKind = kind;
    }
    const bar = playing ? Math.round(fraction * bars.length) : 15;
    if (lastBar !== bar) {
      Array.from($('wave').children).forEach((el, i) => el.classList.toggle('filled', i < bar));
      lastBar = bar;
    }
    const time = Math.max(0, Math.round(seconds * (playing ? 1 - fraction : 1)));
    const stamp = Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0');
    if ($('duration').textContent !== stamp) $('duration').textContent = stamp;
  }
});

function showWords() {
  if (!unit) return;
  const line = $('sentence');
  line.lang = reveal ? 'en-US' : 'zh-CN';
  line.classList.toggle('concealed', !reveal);
  line.classList.toggle('long', unit.turn.en.length > 40);
  if (reveal) line.textContent = unit.turn.en;
  else line.innerHTML = icon('Eye') + '点此看英文';
  line.title = reveal ? '点按播放英文' : '显示英文原句';
  $('translation').textContent = translated ? unit.turn.zh : '';
  $('translation').hidden = !translated;
  $('translate').innerHTML = icon('Languages') + (translated ? '收起翻译' : '看翻译');
  $('translate').setAttribute('aria-pressed', String(translated));
  const saved = state.saved.includes(unit.key);
  $('save').innerHTML = icon(saved ? 'BookmarkCheck' : 'Bookmark') + (saved ? '已收藏' : '收藏');
  $('save').setAttribute('aria-pressed', String(saved));
  $('save').setAttribute('aria-label', saved ? '取消收藏' : '收藏本句');
}

function render() {
  unit = current(state);
  const review = state.review;
  const lesson = unit?.lesson || (review ? units.get(review.list.at(-1)).lesson : lessons.find(l => l.id === state.scene));
  const src = './assets/' + lesson.id + '.jpg';
  if ($('photo').getAttribute('src') !== src) $('photo').src = src;
  $('photo').alt = {
    airport:'女旅客拉着挂红色行李牌的银色箱子', cafe:'机场咖啡师递来一杯饮品', hotel:'酒店前台递来一张房卡'
  }[lesson.id];
  $('title').textContent = lesson.title;
  $('loc').textContent = lesson.location;
  $('steps').innerHTML = (review ? '<small>回练</small>' : '') +
    (unit ? `${review ? review.index + 1 : unit.index + 1} / ${review ? review.list.length : lesson.turns.length}` : icon('CircleCheck') + '已完成');
  document.querySelector('.captionbtn').dataset.action = unit ? 'task' : 'route';
  document.querySelector('.captionbtn').setAttribute('aria-label', unit ? '查看本幕任务' : '旅行路线');
  document.querySelector('.inner').hidden = !unit;
  $('ending').hidden = !!unit;
  $('ending').innerHTML = unit ? '' : view.finish(state);
  draft = '';
  rating = null;
  translated = false;
  reveal = !state.listenFirst;
  player.prepare(unit);
  if (unit) {
    $('goal').innerHTML = `${icon('Lightbulb')}<span>${unit.turn.goal}</span><b>提示</b>`;
    showWords();
  }
  resumeClock();
}

function closeSheet() {
  releaseClip();
  if (sheet.open) sheet.close();
  document.body.append(toast);
  modal.replaceChildren();
  page = '';
  player.stop();
  resumeClock();
}

function transition(change) {
  cancelMic();
  closeSheet();
  pauseClock();
  change();
  save();
  render();
  window.scrollTo(0,0);
}
function navigate(scene, restart = false) {
  transition(() => {
    leaveReview(state);
    state.scene = scene;
    const target = lessons.find(l => l.id === scene);
    if (restart || state.positions[scene] === target.turns.length) {
      state.positions[scene] = 0;
      target.turns.forEach((_, i) => delete state.pending[scene + '-' + i]);
    }
  });
}

function show(name, html) {
  releaseClip();
  pauseClock();
  player.stop();
  toast.hidden = true;
  page = name;
  modal.innerHTML = html;
  modal.scrollTop = 0;
  if (!sheet.open) sheet.showModal();
  modal.querySelector('.close')?.focus({ preventScroll:true });
  resumeClock();
}
function help() {
  show('task',view.task(unit,level,taskBack));
}
function answer(warning = '', focus = false) {
  show('keys',view.answer(unit.turn,warning,!!draft));
  if (warning) $('warning').textContent = warning;
  $('answer').value = draft;
  if (focus) $('answer').focus();
}
function compare() {
  track('examples');
  const end = state.review ? state.review.index + 1 === state.review.list.length : unit.index + 1 === unit.lesson.turns.length;
  show('compare',view.compare(unit.turn,!!draft.trim(),rating,end));
  if ($('reply')) $('reply').textContent = draft.trim();
}
function history() {
  show('history',view.history(state,historyLimit,storageOK));
}
function copySummary() {
  const content = summary(state);
  function manualCopy() {
    if (page !== 'history') return;
    show('summary',view.head('长按复制摘要','history') +
      '<textarea id="summary" readonly rows="8" aria-label="练习摘要"></textarea>' + view.button('history','返回档案'));
    $('summary').value = content;
    $('summary').select();
  }
  try {
    navigator.clipboard.writeText(content).then(() => notify('已复制练习摘要'), manualCopy);
  } catch { manualCopy(); }
}
function download() {
  const data = JSON.stringify(journal(state),null,2);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data],{type:'application/json;charset=utf-8'}));
  link.download = '旅行英语-练习档案-' + new Date().toISOString().slice(0,10) + '.json';
  sheet.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href),60000);
}

const actions = {
  close: closeSheet,
  menu: () => show('menu',view.menu(state,storageOK)),
  about: () => show('about',view.about()),
  route: () => show('route',view.route(state)),
  select: id => navigate(id),
  restart: () => navigate(state.scene,true),
  leaveReview: () => transition(() => leaveReview(state)),
  saved: () => show('saved',view.collection(state,'saved')),
  weak: () => show('weak',view.collection(state,'weak')),
  single(key) {
    const type = page;
    transition(() => startReview(state,type,key));
  },
  review: type => transition(() => startReview(state,type)),
  listenFirst() {
    state.listenFirst = !state.listenFirst;
    reveal = !state.listenFirst;
    translated = false;
    modal.querySelector('[role=switch]').setAttribute('aria-checked',String(state.listenFirst));
    save();
    showWords();
  },
  play: () => player.toggle('normal',() => track('plays')),
  slow: () => player.toggle('slow',() => track('plays','slow')),
  sample: kind => player.toggle(kind,() => track('shadow')),
  text() {
    if (reveal) actions.play();
    else { reveal = true; showWords(); }
  },
  translate() {
    translated = !translated;
    if (translated) track('translations');
    showWords();
  },
  save() {
    if (state.saved.includes(unit.key)) state.saved = state.saved.filter(k => k !== unit.key);
    else state.saved.push(unit.key);
    save();
    showWords();
  },
  task() {
    taskBack = page === 'keys' ? 'keys' : '';
    level = 0;
    help();
  },
  hint() {
    level = 1;
    track('hints');
    help();
  },
  examples() {
    level = 2;
    track('examples');
    help();
  },
  backToAnswer: () => taskBack ? answer('',true) : closeSheet(),
  keys: () => answer('',true),
  compare, direct:compare,
  rate(i) {
    rating = Number(i);
    modal.querySelectorAll('.choices button').forEach((el,index) => el.setAttribute('aria-pressed',String(index === rating)));
    $('advance').disabled = false;
  },
  retry() {
    rating = null;
    draft = '';
    closeSheet();
  },
  advance() {
    if (page !== 'compare' || rating === null) return;
    transition(() => advance(state,ratings[rating]));
  },
  history() { historyLimit = 12; history(); },
  more() {
    const offset = modal.scrollTop;
    historyLimit += 24;
    history();
    modal.scrollTop = offset;
  },
  copy: copySummary, download,
  clear: () => show('clear',view.confirmClear()),
  erase() {
    if (page !== 'clear') return;
    transition(() => {
      try { localStorage.removeItem(storeKey); storageOK = true; } catch { storageOK = false; }
      state = fresh();
    });
    notify(storageOK ? '本机练习数据已清空' : '已重置本页，浏览器存储不可用');
  },
  pack: showPack,
  checkPack() {
    if (packState.action==='重新打开') window.location.reload();
    else checkPack();
  },
  record: () => beginMic(),
  dictate: () => beginMic(true),
  listenBack, stopMic, cancelMic
};

document.addEventListener('click',event => {
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled || (sheet.open && !sheet.contains(button)) ||
      (listening.open && !listening.contains(button))) return;
  actions[button.dataset.action]?.(button.dataset.value);
});
modal.addEventListener('input',event => {
  if (event.target.id === 'answer') {
    draft = event.target.value;
    rating = null;
  }
});
sheet.addEventListener('cancel',e => { e.preventDefault(); closeSheet(); });
sheet.addEventListener('click',e => {
  if (e.target !== sheet) return;
  const r = sheet.getBoundingClientRect();
  if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) closeSheet();
});


// The green key records locally. Browser recognition has its own opt-in action.
let capture = null, pointer = null, replay = null;
function releaseClip() {
  if (!replay) return;
  const {audio,url}=replay;
  replay=null;
  audio.onended=audio.onerror=null;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  URL.revokeObjectURL(url);
}

function hearRecording(blob) {
  if (typeof Audio !== 'function' || !URL.createObjectURL) return answer('当前浏览器无法回听，可直接自评。');
  show('replay',view.head('听听自己怎么说') +
    `<p class="goaltext">${icon('Lightbulb')}${unit.turn.goal}</p>
     <button id="listenBack" class="big secondary" data-action="listenBack">${icon('Play')}回听录音</button>
     <p class="note">只在本机回听。离开这里就会清除录音。</p>
     <div class="record-actions">${view.button('record',icon('Mic')+'重新录','textlink')}${view.button('keys',icon('Keyboard')+'键盘回答','textlink')}</div>` +
     view.button('compare','对照参考并自评'));
  try {
    const audio=new Audio();
    const url=URL.createObjectURL(blob);
    const session=replay={audio,url};
    audio.onended=()=>{
      if (session===replay) $('listenBack').innerHTML=icon('Play')+'再次回听';
    };
    audio.onerror=()=>{
      if (session===replay) answer('当前录音无法回听，仍可输入或直接自评。');
    };
    audio.src=url;
  } catch {
    answer('录音无法播放，可以直接自评。');
  }
}
function listenBack() {
  if (!replay) return;
  const session=replay;
  const audio=session.audio;
  if (!audio.paused) {
    audio.pause();
    audio.onended();
    return;
  }
  $('listenBack').innerHTML=icon('Square')+'停止回听';
  try {
    audio.currentTime=0;
    audio.play()?.catch(()=>{
      if (session===replay) {
        audio.onended();
        notify('播放失败，请再试一次');
      }
    });
  } catch { audio.onerror(); }
}

function beginMic(online=false) {
  if (capture || !unit) return;
  if (sheet.open) closeSheet();
  player.stop();
  rating=null;
  if (online && (!canDictate() || navigator.onLine===false)) {
    answer(navigator.onLine===false ? '离线时请用键盘或直接自评。' : '当前浏览器不支持听写，可改用键盘。');
    return;
  }
  const session=capture={text:'',stopping:false,online};
  $('heard').textContent=unit.turn.goal;
  $('miclabel').textContent=online ? '请说英文' : '正在打开麦克风…';
  $('stopmic').disabled=false;
  listening.showModal();
  function finish(error,blob) {
    if (capture!==session) return;
    capture=pointer=null;
    listening.close();
    $('heard').textContent='';
    if (online) {
      if (session.text) draft=session.text;
      answer(error||'');
    } else if (error) {
      answer(error+'可以直接开口自评或使用键盘。');
    } else {
      draft='';
      hearRecording(blob);
    }
  }
  if (online) {
    session.api=dictate({
      onText(text) {
        if (capture!==session) return;
        session.text=text;
        $('heard').textContent=text || unit.turn.goal;
      },
      onEnd:finish
    });
  } else {
    session.api=recordLocal({
      onStart() {
        if (capture===session) $('miclabel').textContent='本机录音中 · 最长 25 秒';
      },
      onFinish:finish
    });
  }
}
function stopMic() {
  if (!capture || capture.stopping) return;
  capture.stopping=true;
  $('miclabel').textContent=capture.online ? '正在整理听写…' : '准备回听…';
  $('stopmic').disabled=true;
  capture.api.stop();
}
function cancelMic() {
  const session = capture;
  capture = pointer = null;
  session?.api.cancel();
  if (listening.open) listening.close();
  $('heard').textContent = '';
}
listening.addEventListener('cancel',e => { e.preventDefault(); cancelMic(); });
mic.addEventListener('contextmenu',e => e.preventDefault());
mic.addEventListener('pointerdown',e => {
  if (e.button !== 0 || !e.isPrimary || pointer || sheet.open || listening.open) return;
  pointer = { id:e.pointerId, start:performance.now() };
  try { mic.setPointerCapture(e.pointerId); } catch { /* document also handles release */ }
  beginMic();
});
document.addEventListener('pointerup',e => {
  if (pointer?.id !== e.pointerId) return;
  const held = performance.now() - pointer.start >= 310;
  pointer = null;
  if (held) stopMic();
},true);
document.addEventListener('pointercancel',e => {
  if (pointer?.id === e.pointerId) cancelMic();
},true);
mic.addEventListener('click',e => {
  if (e.detail === 0 || !window.PointerEvent) beginMic();
});

function suspend() {
  cancelMic();
  if (page==='replay') closeSheet();
  player.stop();
  pauseClock();
  save();
}
document.addEventListener('visibilitychange',() => document.hidden ? suspend() : resumeClock());
window.addEventListener('pagehide', suspend);
window.addEventListener('pageshow', resumeClock);
// iOS can resize only the visual viewport when its keyboard opens.
function fitSheet() {
  const viewport = window.visualViewport;
  const style = document.documentElement.style;
  style.setProperty('--usable', Math.max(140,viewport.height - 16) + 'px');
  style.setProperty('--keyboard', Math.max(0,innerHeight - viewport.height - viewport.offsetTop) + 'px');
}
window.visualViewport?.addEventListener('resize',fitSheet);
window.visualViewport?.addEventListener('scroll',fitSheet);
render();

let packState;
function updatePack(info) {
  packState=info;
  $('pack').dataset.state=info.busy?'busy':info.ready?'ready':'retry';
  $('packLabel').textContent=info.label;
  if (page==='pack') {
    $('packTitle').textContent=info.label;
    $('packInfo').textContent=info.detail;
    $('packCheck').textContent=info.busy?'请稍候…':info.action;
    $('packCheck').disabled=info.busy;
  }
}
function showPack() {
  show('pack',view.head('离线课包')+`
    <div class="hilite"><b id="packTitle"></b><p id="packInfo"></p></div>
    <button class="big primary" data-action="checkPack" id="packCheck"></button>
    <h3>从主屏幕继续练</h3>
    <p>在 Safari 中点分享，选择「添加到主屏幕」。先联网从图标打开一次，看到「离线可用」后就可以关掉网页，断网再开。</p>
    <p class="note">主屏幕和浏览器可能分开存储。请在常用入口检查课包，清理数据前先导出档案。原声和录音回听可离线使用，在线听写及部分系统朗读需要网络。</p>`);
  updatePack(packState);
}
const checkPack=connectPack(updatePack,()=>player.loadLocal());
$('boot').hidden=true;
