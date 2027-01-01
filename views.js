import { icons } from './icons.js';
import { lessons } from './lessons.js';
import { ratings, units, weakList, duration, stats, reviewKeys } from './practice.js';
import { breaks } from './breaks.js';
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

function menu(state, local, syncLabel) {
  return head('练习与设置') +
    list('route','Map','旅行路线','洛杉矶 · 第 1 天') +
    list('pack','CloudDownload','离线课包','检查与更新') +
    list('history','NotebookText','练习档案',state.history.length + ' 次自评') +
    list('sync','ChartNoAxesColumn','统计同步',syncLabel) +
    list('saved','Bookmark','我的收藏',state.saved.length + ' 句') +
    list('weak','Repeat2','待加强',weakList(state).length + ' 句') +
    list('about','CircleHelp','使用与隐私','添加到主屏幕') +
    (local ? '' : '<p class="warning">浏览器无法保存进度，关闭页面前请导出档案。</p>');
}

function about() {
  return head('使用与隐私','menu') + `
  <h3>听完一句，试着回答</h3>
  <p>点声波听原声。每句都能单独收起原文，本机会记住。点「这句没听清」可以拆开听，再回到整句原速。练习档案里能找到常听的片段。</p>
  <p>用自己的话回应。按住录音，松手后回听并自评。也可以轻点开始，再点「说完了」。每次最多录 25 秒。</p>
  <h3>不方便开口时</h3>
  <p>点键盘输入，或使用手机键盘上的听写键。也可以在心里想好答案，直接自评。点灯泡能看情境、表达和例句。</p>
  <h3>添加到主屏幕</h3>
  <p>在 iPhone 的 Safari 里点分享，再选「添加到主屏幕」。安卓可从浏览器菜单选择安装或添加到主屏幕。</p>
  <h3>数据和离线使用</h3>
  <p>同步默认关闭。配对后，只发送新完成的自评统计。分段听记录只留在本机。断网时待发内容暂存在本机，恢复联网后打开练习即可补传。</p>
  <h3>回答录音同步（可选）</h3>
  <p>${voicePrivacy}</p>
  <p>没有配对、暂停或关闭录音同步时，新录音只供临时回听。手工导出不含录音和回答。「在线听写」由浏览器处理，可能联网传送语音，听写结果不会同步。</p>
  <p class="note">首次联网等到「离线可用」。添加到主屏幕后，请从新图标联网打开一次并核对。点小喇叭可离线听关键表达和参考说法。若仍听不到，请检查媒体音量和蓝牙输出。清理浏览器数据前请先导出档案。</p>`;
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
const lineInfo = '<p id="lineStatus" class="note" role="status" hidden></p>'+
  '<button id="lineRetry" data-action="retryLines" class="textlink full" hidden>重试加载跟读音频</button>';
const prompt = turn => `<p class="goaltext">${icon('Lightbulb')}${turn.goal}</p>`;

// Blind hints are independent of the transcript, including accessible names.
const ears = {
  'airport-0':['听第二个词轻轻带过的尾音。','后面三个短词一口气连起来。'],
  'airport-1':['听开头的摩擦音。','词尾很轻。','前一个词的尾音连到下一个词。','留意后一个词开头的气流声。'],
  'airport-2':['开头是一声短短的感叹。','第一个词很轻，后两个词重读。','听最后两个词之间的连音。'],
  'airport-3':['最后一个音拉长了。','两个词连读，听起来像一个。','前一个词的尾音连到元音。','前短后长，重音在后面。'],
  'cafe-0':['后两个词连起来听。','第一个词的尾音很轻。','前一个词弱读，后一个词更清楚。'],
  'cafe-1':['听末尾两个短词的连读。','留意最后的复数尾音。','前两个词连得很快。'],
  'cafe-2':['听金额开头的气流声。','后一个词比前一个长。','中间的词很短，末尾拉长。'],
  'cafe-3':['中间的词拉得较长。','重音在最后一个音节。'],
  'hotel-0':['先听短短的问候。','两个词轻轻带过。','鼻音连着后面的元音。'],
  'hotel-1':['前两个词连读。','前半轻，后半重。','两个词连起来像一个词。','中间的词尾有轻轻的卷舌音。'],
  'hotel-2':['第一个词的尾音连到元音。','中间的词很轻。','留意短促的尾音。'],
  'hotel-3':['听第二个词开头的气流声。','别漏掉中间的短音。','开头很轻，马上接下一个词。']
};

export function originalLabel(shown) {
  return shown ? '收起原文' : '看原文';
}

export function split(unit,state,slow,ready) {
  const key=unit.key, shown=state.originals[key], row=state.listening[key];
  const disabled=ready===true?'':'disabled';
  return head('分段听') +
    `<div class="part-tools">
       <button data-action="original" aria-expanded="${shown}" id="partWords">${icon(shown?'EyeOff':'Eye')}${originalLabel(shown)}</button>
       <button data-action="partSpeed" id="partSpeed" aria-pressed="${slow}">${icon('Turtle')}分段慢速</button>
     </div>
     ${ready===false ? '<p class="warning" role="status">本句原声未备好，请检查离线课包。</p>'+button('split','重试加载','textlink full') :
        ready ? '' : '<p class="note" role="status">正在读取本句原声…</p>'}
     <div class="parts">`+
    breaks[key].map(({text,tip},i)=>{
      const picks=row?.picks[i]||0;
      const hint=shown?tip:ears[key][i];
      return `<button class="part" data-action="part" data-value="${i}" ${disabled}>
        ${shown?`<span class="part-no">${i+1}</span>`:''}
        <span class="part-copy">${shown?`<b lang="en-US">${text}</b>`:`<b>第 ${i+1} 段</b>`}
        ${hint?`<small>${hint}</small>`:''}</span>
        <small id="picks${i}">${picks?'听过 '+picks+' 次':''}</small>${icon('CirclePlay')}</button>`;
    }).join('')+
    `</div><div class="duo part-bottom">
      <button class="big secondary" data-action="part" data-value="all" id="sequence" ${disabled}>${icon('ListMusic')}逐段听</button>
      <button class="big primary" data-action="play" id="whole">${icon('Play')}整句原速</button>
    </div>`;
}

function task({lesson, turn}, level, back) {
  return head('这一句怎么接',back) + `<p>${lesson.setup}</p>${prompt(turn)}` +
    (level < 1 ? button('hint','给我一点提示','big secondary') :
      `<div class="hilite"><small>关键表达 · 听一遍，跟着说</small>
      ${line('phrase',turn.phrase)}<span>${turn.gloss}</span></div>
      <p class="note">${turn.tip}</p>` + lineInfo +
      (level < 2 ? button('examples','看参考说法','big secondary') :
        `<h3>可以这样说</h3>${line('example',turn.example)}${line('alt',turn.alt)}`)) +
    button('backToAnswer',back ? '继续回答' : '我来试试') +
    (level ? button('record',icon('Mic')+'用自己的话回答','textlink full') : '') +
    button('compare','已经想好，直接自评','textlink full');
}

function answer(turn, warning, hasText) {
  return head(hasText ? '编辑你的回答' : '换你来回答') + prompt(turn) +
    (warning ? '<p class="warning" id="warning"></p>' : '') +
    `<textarea id="answer" aria-label="你的英文回答" lang="en-US" rows="3" maxlength="500" autocomplete="off" spellcheck="false" placeholder="在这里输入英文…"></textarea>
    <p class="note">回答仅在本句显示。可用手机键盘听写。</p>
    ${button('dictate',icon('Mic')+'在线听写 · 系统可能联网处理语音','textlink online-speech')}
    <div class="duo">${button('task',icon('Lightbulb')+'看提示','big secondary')}${button('compare','看参考并自评')}</div>` +
    button('direct','不用输入，直接自评','textlink full');
}

function compare(turn, hasText, selected, final, withClip=false) {
  return head('这句接得怎么样？','keys') +
    (hasText ? '<div class="hilite"><small>你的回答</small><p lang="en-US" id="reply"></p></div>' : prompt(turn)) +
    `<p class="note">听懂对方了吗？回应清楚、得体就好。用自己的话说，例句只供参考。</p>
    <h3>一种说法</h3>${line('example',turn.example)}
    <div class="hilite"><small>可跟读的表达 · ${turn.gloss}</small>${line('phrase',turn.phrase)}</div>${lineInfo}
    ${withClip ? '<p id="clipNotice" class="note">完成自评会同步这段录音。点「再答一次」可放弃。</p>' : ''}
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

function lineTitle(state,key) {
  const {turn,index} = units.get(key);
  return state.originals[key] ? `<b lang="en-US">${turn.en}</b>` : `<b>第 ${index+1} 句 · ${turn.goal}</b>`;
}

function listeningNote(state,key) {
  const row=state.listening[key];
  if (!row) return '';
  const most=Math.max(...row.picks);
  const indices=row.picks.flatMap((n,i)=>n===most ? [i+1] : []);
  const point=most ? ' · 第 '+indices.join('、')+' 段'+(indices.length>1?'各':'')+'点听 '+most+' 次' : '';
  return `<span class="sub">分段听 ${row.times} 次 · 慢速 ${row.slow} 次${point}</span>`;
}

function collection(state, type) {
  const [title,note]={
    saved:['我的收藏','点练习页上的书签收藏一句。'],
    weak:['待加强','上次自评为「没听清」或「不会回」的句子会出现在这里。顺利接上后自动移出。'],
    listening:['分段听记录','按分段播放次数排列。逐段听算一次，单独点听最多的片段会标出来。仅保存在本机。']
  }[type];
  const keys = reviewKeys(state,type);
  return head(title,type==='listening'?'history':'menu') +
    `<p class="note">${note}</p>` +
    (keys.length ? button('review','回练全部 ' + keys.length + ' 句','big primary',type) : '<p>这里暂时没有句子。</p>') +
    keys.map(key => {
      const {lesson} = units.get(key);
      return button('single',`<span class="meta">${lesson.title}<span>练这一句</span></span>${lineTitle(state,key)}${listeningNote(state,key)}`,'hist',key);
    }).join('');
}

function history(state, limit, local, syncLabel) {
  const s = stats(state);
  return head('练习档案','menu') + `<div class="stats">
    <small><strong>${s.unique} / ${units.size}</strong>练过的句子</small>
    <small><strong>${state.history.length}</strong>自评次数</small>
    <small><strong>${s.replays}</strong>重听次数</small></div>
    <p class="note">${duration(s.ms)} · 慢放 ${s.slow} 次 · 看翻译 ${s.translations} 次</p>
    <p class="note">${local ? '档案保存在当前浏览器。' : '当前浏览器无法保存档案，请及时导出。'}上方只统计已自评的练习。手工导出含课程原文和参考说法，不含回答、录音或分段听记录。</p>
    <div class="duo">${button('copy',icon('Copy')+'复制摘要','big secondary')}${button('download',icon('Download')+'导出文件')}</div>` +
    list('sync','ChartNoAxesColumn','统计同步',syncLabel) +
    list('listening','Headphones','分段听记录',reviewKeys(state,'listening').length + ' 句') +
    list('weak','Repeat2','待加强',weakList(state).length + ' 句') +
    (state.history.length ? `<h3>最近练习</h3>` : '<p class="note">完成第一次自评后，这里会显示逐句记录。</p>') +
    state.history.slice(-limit).reverse().map(h => {
      const {lesson} = units.get(h.key);
      const date = new Date(h.at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
      return `<article class="hist"><span class="meta">${lesson.title} · ${h.rating}${h.review ? ' · 回练' : ''}<time>${date}</time></span>
      ${lineTitle(state,h.key)}<span class="sub">播放 ${h.plays} · 重听 ${Math.max(0,h.plays-1)} · 慢放 ${h.slow} · 翻译 ${h.translations} · ${duration(h.ms)}</span></article>`;
    }).join('') +
    (state.history.length > limit ? button('more','查看更多','textlink full') : '') +
    button('clear',icon('Trash2')+'清空本机练习数据','textlink danger full');
}

function confirmClear() {
  return head('清空本机练习数据？','history') + '<p>将删除本机档案、进度、收藏和设置，同时解除配对、清除待发统计和录音。清空后无法恢复。已发出的内容无法撤回，彻底吊销请在家中操作。</p>' +
    button('erase','确认清空','big danger') + button('history','取消','textlink full');
}

export const voicePrivacy='自由回答和跟读都适用。开启录音同步后，只有从回听页进入并完成自评，才会同步本次最后一段主动录音（最多 1 MB）。家里电脑接收后会从中转删除录音。所有已同步的回答录音都会交给你本人的私有 GPT 对话逐条听，每周三和周日集中反馈。录音可能保留在该对话中，不发给其他 AI。请勿说出个人信息。';
const syncModes = {
  disabled:['未启用','尚未配置家庭接收服务。练习留在本机，仍可手工导出。'],
  storage:['存储异常','暂时无法确认待发统计，请先导出本机档案，再重新打开检查。'],
  revoked:['已停止同步','未能保存隐私设置，已撤销本机发送许可。请清除本机配对和待发内容，再重新配对。'],
  volatile:['本页已停发','未能保存设置。请先断网，恢复存储后再清除配对。清除前不要刷新或重开，旧设置可能仍有效。'],
  off:['未配对','默认关闭。配对后只同步新完成的自评，不补传已有档案。'],
  on:['已开启','每次自评完成后自动发送。断网时保留在本机，联网后打开练习即可补传。'],
  paused:['已暂停','待发统计已保留。暂停期间的新练习只留在本机，恢复后也不会补传。'],
  waiting:['等待联网','保持配对，联网后打开练习即可补传。'],
  sending:['发送中','正在发送待同步的统计。'],
  retry:['等待重试','还没收到确认。打开练习并保持联网，稍后会自动重试。'],
  limit:['稍后重试','接收次数已达上限。待发统计仍在本机，稍后会自动重试。'],
  unauthorized:['配对失效','已停止发送。请先导出本机档案，再解除配对并获取新码。'],
  invalid:['记录异常','已停止发送。请导出本机档案，核对接收服务。'],
  conflict:['记录冲突','相同编号的记录存在差异，已停止发送。请先导出本机档案。']
};
export function syncLabel({mode,count,clips}) {
  return mode === 'on' && (count || clips) ? '待发 '+(count+clips) : syncModes[mode][0];
}
export function syncPanel(status,back) {
  const {mode,count,latest} = status;
  const [label,detail] = syncModes[mode];
  const paired = !['off','disabled','storage','revoked','volatile'].includes(mode);
  const meta = paired ? '<small>待发统计 '+count+' 条 · '+(latest ? '上次确认 '+new Date(latest).toLocaleString('zh-CN',
    {month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}) : '暂无确认')+'</small>' : '';
  let html = head('统计同步',back)+'<div class="hilite" role="status"><b>'+label+'</b><p>'+detail+'</p>'+meta+'</div>';
  if (mode === 'disabled') return html + button('history','查看本机档案','big secondary');
  if (mode === 'storage' || mode === 'revoked' || mode === 'volatile') return html + button('history','查看本机档案','big secondary')+
    button('unlink','解除本机配对','textlink danger full');
  html += '<p class="note">统计含练习和记录编号、本机日期、自评、用时和播放、慢放、提示、翻译次数，供家中分析。不发送文字回答、听写结果或课程原文。</p>';
  const explanation = '<p class="note">'+voicePrivacy+'</p>';
  if (!paired) return html +
    '<label for="pairCode">一次性配对码</label>'+
    '<input id="pairCode" type="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="48" placeholder="输入或粘贴 20 位配对码">'+
    '<label class="consent"><input type="checkbox" id="pairClips">同步回答录音（可选）</label>'+explanation+
    '<label class="consent"><input type="checkbox" id="pairAgree">我同意发送练习统计，以及上方勾选的录音</label>'+
    '<p id="pairError" role="alert" class="warning" hidden></p>'+
    '<button class="big primary" id="pairSubmit" data-action="pair">配对并开启</button>';
  const clipIssue = {unauthorized:'录音授权失效，请检查配对',invalid:'录音未获接收，请检查格式',
    conflict:'录音编号冲突，已停止发送录音',limit:'录音已达限额，稍后自动重试',retry:'录音等待重试'};
  const stateText = mode==='paused'?'同步已暂停':mode==='waiting'?'等待联网':clipIssue[status.clipError] ||
    (status.clipBusy?'正在发送录音':status.recording?'自评完成后发送':'当前只在本机回听');
  html += '<button class="listrow" role="switch" data-action="toggleClips" aria-checked="'+!!status.enabled+'">'+icon('Mic')+'同步回答录音<i></i></button>'+
    '<p class="note">'+(status.enabled ? stateText+' · 待发录音 '+status.clips+' 段。关闭会清除待发录音。':'录音只在本机回听。')+'</p>'+explanation;
  if (mode==='paused') html += button('resumeSync','恢复同步');
  else if (!['unauthorized','invalid','conflict'].includes(mode)) {
    if ((count && mode==='retry') || status.clipError==='retry') html += button('syncNow','现在重试');
    html += button('pauseSync','暂停同步','big secondary');
  }
  return html + button('unlink','解除本机配对','textlink danger full');
}
export function unlink() {
  return head('解除本机配对？','sync')+'<p>本机档案会保留。配对口令、待发统计和录音将删除，重新配对也不会补发。已发出的内容无法撤回。如需彻底吊销口令，请在家中操作。</p>'+
    button('forgetSync','确认解除','big danger')+button('sync','取消','textlink full');
}
