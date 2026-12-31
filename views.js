import { icons } from './icons.js';
import { lessons } from './lessons.js';
import { ratings, units, weakList, duration, stats } from './practice.js';
export { icon, head, button, menu, about, route, task, answer, compare, finish, collection, history, confirmClear };

function icon(name) {
  return `<svg aria-hidden="true" class="${name.toLowerCase()}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">${icons[name]}</svg>`;
}

function button(action, label, cls = 'big primary', arg = '') {
  return `<button class="${cls}" data-action="${action}" data-value="${arg}">${label}</button>`;
}

function list(action, name, label, extra = '') {
  return button(action, `${icon(name)}${label}<span class="sub">${extra}</span>${icon('ChevronRight')}`, 'listrow');
}

function head(title, back = '') {
  return `<div class="sheethead">
    ${back ? `<button class="back" data-action="${back}" aria-label="返回">${icon('ChevronLeft')}</button>` : ''}
    <h2 id="modalTitle">${title}</h2>
    <button class="close" data-action="close" aria-label="关闭">${icon('X')}</button>
  </div>`;
}

function menu(state, local) {
  return head('练习与设置') +
    list('route','Map','旅行路线','洛杉矶 · 第 1 天') +
    list('pack','CloudDownload','离线课包','检查与更新') +
    list('history','NotebookText','练习档案',state.history.length + ' 次自评') +
    list('saved','Bookmark','我的收藏',state.saved.length + ' 句') +
    list('weak','Repeat2','待加强',weakList(state).length + ' 句') +
    `<button class="listrow" data-action="listenFirst" role="switch" aria-checked="${state.listenFirst}">${icon('Headphones')}先听再看<i></i></button>
    <p class="note">开启后，每句先隐藏英文，点一下就能看原文。中文翻译始终由你点开。</p>` +
    list('about','CircleHelp','使用与隐私','添加到主屏幕') +
    (local ? '' : '<p class="warning">浏览器无法保存进度，关闭页面前请导出档案。</p>');
}

function about() {
  return head('使用与隐私','menu') + `
  <h3>听完一句，试着回答</h3>
  <p>点声波听原声。按住录音，松手后回听并自评。也可以轻点开始，再点「说完了」。每次最多录 25 秒。</p>
  <h3>不方便开口时</h3>
  <p>点键盘输入，或使用手机键盘上的听写键。也可以在心里想好答案，直接自评。点灯泡能看情境、表达和例句。</p>
  <h3>添加到主屏幕</h3>
  <p>在 iPhone 的 Safari 里点分享，再选「添加到主屏幕」。安卓可从浏览器菜单选择安装或添加到主屏幕。</p>
  <h3>数据和离线使用</h3>
  <p>录音只在本机临时回听，关闭回听、切句或离开时清除。档案不含录音和回答。键盘里的「在线听写」由浏览器处理，可能联网传送语音。</p>
  <p class="note">首次联网等到「离线可用」。添加到主屏幕后，请从新图标联网打开一次并核对。系统朗读例句可能需要语音包或网络。清理浏览器数据前请先导出档案。</p>`;
}

function route(state) {
  return head('洛杉矶 · 第 1 天') +
    (state.review ? button('leaveReview','回到故事','textlink') : '') +
    lessons.map(l => {
      const n = state.positions[l.id];
      const action = n === l.turns.length ? '重练' : state.scene === l.id || n ? '继续' : '开始';
      return button('select',`<img src="./assets/${l.id}.jpg" alt=""><span><small>${l.location}</small><strong>${l.title}</strong>
        <small>已完成 ${n} / ${l.turns.length} 句</small></span><em>${action}</em>`,'lessonrow',l.id);
    }).join('') +
    (state.positions[state.scene] && !state.review ? button('restart',icon('RotateCcw')+'从本幕第一句重练','textlink full') : '') +
    list('weak','Repeat2','待加强',weakList(state).length + ' 句') + list('saved','Bookmark','我的收藏',state.saved.length + ' 句');
}

const line = (kind, text) => button('sample',`<span lang="en-US">${text}</span>${icon('Volume2')}`,'listenline',kind);
const prompt = turn => `<p class="goaltext">${icon('Lightbulb')}${turn.goal}</p>`;

function task({lesson, turn}, level, back) {
  return head('这一句怎么接',back) + `<p>${lesson.setup}</p>${prompt(turn)}` +
    (level < 1 ? button('hint','给我一点提示','big secondary') :
      `<div class="hilite"><small>关键表达 · 听一遍，跟着说</small>
      ${line('phrase',turn.phrase)}<span>${turn.gloss}</span></div>
      <p class="note">${turn.tip}</p>` +
      (level < 2 ? button('examples','看参考说法','big secondary') :
        `<h3>可以这样说</h3>${line('example',turn.example)}${line('alt',turn.alt)}`)) +
    button('backToAnswer',back ? '继续回答' : '我来试试') +
    (level ? button('record',icon('Mic')+'录一遍跟读','textlink full') : '') +
    button('compare','已经想好，直接自评','textlink full');
}

function answer(turn, warning, hasText) {
  return head(hasText ? '核对你的回答' : '换你来回答') + prompt(turn) +
    (warning ? '<p class="warning" id="warning"></p>' : '') +
    `<textarea id="answer" aria-label="你的英文回答" lang="en-US" rows="3" maxlength="500" autocomplete="off" spellcheck="false" placeholder="在这里输入英文…"></textarea>
    <p class="note">回答仅在本句显示。可用手机键盘听写。</p>
    ${button('dictate',icon('Mic')+'在线听写 · 系统可能联网处理语音','textlink online-speech')}
    <div class="duo">${button('task',icon('Lightbulb')+'看提示','big secondary')}${button('compare','对照参考')}</div>` +
    button('direct','不用输入，直接自评','textlink full');
}

function compare(turn, hasText, selected, final) {
  return head('这句接得怎么样？','keys') +
    (hasText ? '<div class="hilite"><small>你的回答</small><p lang="en-US" id="reply"></p></div>' : prompt(turn)) +
    `<h3>参考说法</h3>${line('example',turn.example)}
    <div class="hilite"><small>跟读 · ${turn.gloss}</small>${line('phrase',turn.phrase)}</div>
    <p class="note">意思说到就好。按自己的感受选一项。</p>
    <div class="choices">${ratings.map((label,i) =>
      `<button data-action="rate" data-value="${i}" aria-pressed="${selected===i}">${label}</button>`).join('')}</div>
    <button class="big primary" id="advance" data-action="advance" ${selected === null ? 'disabled' : ''}>${final ? '完成练习' : '下一句'}</button>` +
    button('retry','再答一次','textlink full');
}

function finish(state) {
  if (state.review) {
    return '<h2>回练完成</h2>' + `<p>这次回练了 ${state.review.list.length} 句。最新自评为「没听清」或「不会回」的句子会留在待加强里。</p>` +
      button('leaveReview','回到故事') + button('history','查看练习档案','textlink full');
  }
  const i = lessons.findIndex(l => l.id === state.scene);
  const l = lessons[i], next = lessons[i+1];
  const all = lessons.every(item => state.positions[item.id] === item.turns.length);
  return `<h2>${all ? '洛杉矶的第一天结束了' : '这一幕完成了'}</h2><p>${l.ending}</p>` +
    (next && !all ? button('select','下一幕 · ' + next.title,'big primary',next.id) :
      button(all ? 'history' : 'route',all ? '查看练习档案' : '回到旅行路线')) +
    `<div class="duo">${button('restart','再练本幕','big secondary')}${!next && !all ? button('history','练习档案','big secondary') : button('route','旅行路线','big secondary')}</div>` +
    (weakList(state).length ? button('weak','回练待加强的句子','textlink full') : '');
}

function collection(state, type) {
  const saved = type === 'saved';
  const keys = saved ? state.saved : weakList(state);
  return head(saved ? '我的收藏' : '待加强','menu') +
    `<p class="note">${saved ? '点练习页上的书签收藏一句。' : '上次自评为「没听清」或「不会回」的句子会出现在这里。顺利接上后自动移出。'}</p>` +
    (keys.length ? button('review','回练全部 ' + keys.length + ' 句','big primary',type) : '<p>这里暂时没有句子。</p>') +
    keys.map(key => {
      const {turn,lesson} = units.get(key);
      return button('single',`<span class="meta">${lesson.title}<span>练这一句</span></span><b lang="en-US">${turn.en}</b>`,'hist',key);
    }).join('');
}

function history(state, limit, local) {
  const s = stats(state);
  return head('练习档案','menu') + `<div class="stats">
    <small><strong>${s.unique} / ${units.size}</strong>练过的句子</small>
    <small><strong>${state.history.length}</strong>自评次数</small>
    <small><strong>${s.replays}</strong>重听次数</small></div>
    <p class="note">${duration(s.ms)} · 慢放 ${s.slow} 次 · 看翻译 ${s.translations} 次</p>
    <p class="note">${local ? '档案只存在当前浏览器。' : '当前浏览器无法保存档案，请及时导出。'}只统计已自评的练习。可以把摘要或文件发给阿澈分析，不含你的回答或录音。</p>
    <div class="duo">${button('copy',icon('Copy')+'复制摘要','big secondary')}${button('download',icon('Download')+'导出文件')}</div>` +
    list('weak','Repeat2','待加强',weakList(state).length + ' 句') +
    (state.history.length ? `<h3>最近练习</h3>` : '<p class="note">完成第一次自评后，这里会显示逐句记录。</p>') +
    state.history.slice(-limit).reverse().map(h => {
      const {lesson,turn} = units.get(h.key);
      const date = new Date(h.at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
      return `<article class="hist"><span class="meta">${lesson.title} · ${h.rating}${h.review ? ' · 回练' : ''}<time>${date}</time></span>
      <b lang="en-US">${turn.en}</b><span class="sub">播放 ${h.plays} · 重听 ${Math.max(0,h.plays-1)} · 慢放 ${h.slow} · 翻译 ${h.translations} · ${duration(h.ms)}</span></article>`;
    }).join('') +
    (state.history.length > limit ? button('more','查看更多','textlink full') : '') +
    button('clear',icon('Trash2')+'清空本机练习数据','textlink danger full');
}

function confirmClear() {
  return head('清空本机练习数据？','history') + '<p>将删除当前浏览器里的练习档案、故事进度、收藏和设置。清空后无法恢复。</p>' +
    button('erase','确认清空','big danger') + button('history','取消','textlink full');
}
