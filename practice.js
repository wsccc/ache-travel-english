import { lessons } from './lessons.js';
import { breaks } from './breaks.js';

export const storeKey = 'ache.travel.english.v1';
// r24 drops unknown fields on pagehide. Keep r28-only data independent.
export const listeningKey = 'ache.travel.english.listening.v1';
export function practiceJSON({originals, listening, ...legacy}) {
  return JSON.stringify(legacy);
}
export function listeningJSON({originals, listening}) {
  return JSON.stringify({version:1, originals, listening});
}
export const ratings = ['顺利接上', '没听清', '不会回'];
export const units = new Map();
for (const lesson of lessons) {
  lesson.turns.forEach((turn, index) => {
    const key = lesson.id + '-' + index;
    units.set(key, { key, lesson, index, turn });
  });
}
const counters = ['plays', 'slow', 'translations', 'hints', 'examples', 'shadow', 'ms'];
const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;

export function newAttempt(key) {
  return { key, ...Object.fromEntries(counters.map(k => [k, 0])) };
}

export function fresh() {
  return {
    version: 1, scene: lessons[0].id, listenFirst: false, saved: [], review: null,
    originals: Object.fromEntries([...units.keys()].map(key => [key, true])),
    listening: {},
    positions: Object.fromEntries(lessons.map(l => [l.id, 0])),
    pending: {}, history: []
  };
}

export function restoreListening(state,data) {
  if (data?.version!==1) throw Error('Invalid listening data');
  state.listening={};
  // The old flag is a migration default only. Review and story share the same key.
  for (const key of units.keys()) {
    const shown = data.originals?.[key];
    state.originals[key] = typeof shown === 'boolean' ? shown : !state.listenFirst;
    const row = data.listening?.[key];
    const times = count(row?.times);
    if (times) state.listening[key] = {
      times, slow: Math.min(times, count(row.slow)),
      picks: breaks[key].map((_, i) => Math.min(times, count(row.picks?.[i])))
    };
  }
}

// Reconstruct only known fields. Replies and dictation never enter the journal.
export function restore(raw) {
  const state = fresh();
  if (!raw) return state;
  const data = JSON.parse(raw);
  if (data?.version !== 1) return state;
  if (lessons.some(l => l.id === data.scene)) state.scene = data.scene;
  state.listenFirst = data.listenFirst === true;
  restoreListening(state,data);
  const valid = keys => Array.isArray(keys) ? [...new Set(keys.filter(k => units.has(k)))] : [];
  state.saved = valid(data.saved);
  for (const { id, turns } of lessons) {
    state.positions[id] = Math.min(count(data.positions?.[id]), turns.length);
  }
  const list = valid(data.review?.list);
  if (list.length) {
    state.review = { list, index: Math.min(count(data.review.index), list.length),
      type: ['saved','listening'].includes(data.review.type) ? data.review.type : 'weak' };
  }
  function readCounts(item) {
    const result = newAttempt(item.key);
    for (const key of counters) result[key] = count(item[key]);
    return result;
  }
  for (const [key, item] of Object.entries(data.pending || {})) {
    if (item && units.has(item.key) && (key === item.key || key === 'review-' + item.key)) {
      state.pending[key] = readCounts(item);
    }
  }
  if (Array.isArray(data.history)) {
    for (const item of data.history) {
      if (!units.has(item?.key) || !ratings.includes(item.rating)) continue;
      state.history.push({ ...readCounts(item), at: count(item.at), rating: item.rating, review: !!item.review });
    }
  }
  return state;
}

export function current(state) {
  const { scene, positions, review } = state;
  return units.get(review ? review.list[review.index] : scene + '-' + positions[scene]);
}

function slot(state, key) {
  return state.review ? 'review-' + key : key;
}

export function attempt(state) {
  const unit = current(state);
  if (!unit) return null;
  return state.pending[slot(state, unit.key)] ??= newAttempt(unit.key);
}

export function advance(state, rating) {
  const item = attempt(state);
  if (!item || !ratings.includes(rating)) return;
  const completed = { ...item, rating, at: Date.now(), review: !!state.review };
  state.history.push(completed);
  delete state.pending[slot(state, item.key)];
  if (state.review) state.review.index++;
  else state.positions[state.scene]++;
  return completed;
}

export function weakList(state) {
  const latest = new Map();
  for (const { key, rating } of state.history) latest.set(key, rating);
  return [...latest].filter(([, rating]) => rating !== ratings[0]).map(([key]) => key);
}

// Count a started playback once. Automatic gaps don't imply difficulty with
// every part. Only individually selected parts contribute to the pick counts.
export function heardPart(state, key, part, slow) {
  if (current(state)?.key !== key || (part !== 'all' && !breaks[key]?.[part])) return;
  const row = state.listening[key] ??= { times:0, slow:0, picks:breaks[key].map(() => 0) };
  row.times++;
  if (slow) row.slow++;
  if (part !== 'all') row.picks[part]++;
}

export function reviewKeys(state, type) {
  if (type === 'saved') return [...state.saved];
  if (type === 'listening') return Object.keys(state.listening)
    .sort((a,b) => state.listening[b].times - state.listening[a].times);
  return weakList(state);
}

export function leaveReview(state) {
  state.review = null;
  for (const key of Object.keys(state.pending)) {
    if (key.startsWith('review-')) delete state.pending[key];
  }
}

export function startReview(state, type, onlyKey) {
  const list = onlyKey ? [onlyKey] : reviewKeys(state,type);
  if (!list.length) return false;
  leaveReview(state);
  state.review = { type, list, index: 0 };
  return true;
}

export function stats(state) {
  const total = state.history.reduce((acc, item) => {
    for (const k of counters) acc[k] += item[k];
    acc.replays += Math.max(0, item.plays - 1);
    return acc;
  }, { ...newAttempt(''), replays: 0 });
  total.ratings = ratings.map(rating => state.history.filter(h => h.rating === rating).length);
  total.unique = new Set(state.history.map(item => item.key)).size;
  return total;
}

export function duration(ms) {
  const s = Math.round(ms / 1000);
  return s < 60 ? s + ' 秒' : Math.floor(s / 60) + ' 分 ' + s % 60 + ' 秒';
}

export function summary(state) {
  const s = stats(state);
  const weak = weakList(state);
  return [
    '阿澈旅行英语 · 洛杉矶第 1 天',
    '练过 ' + s.unique + ' / ' + units.size + ' 句，共 ' + state.history.length + ' 次自评，用时 ' + duration(s.ms) + '。',
    ratings.map((name, i) => name + ' ' + s.ratings[i] + ' 次').join('，') + '。',
    '播放 ' + s.plays + ' 次，其中重听 ' + s.replays + ' 次、慢放 ' + s.slow + ' 次。看翻译 ' + s.translations + ' 次，查看提示 ' + s.hints + ' 次。',
    weak.length ? '想再练 ' + weak.length + ' 句，重点是 ' + weak.slice(0, 4).map(k => units.get(k).turn.phrase).join(' / ') : '',
    '请根据自评和听力记录，帮我安排下一次旅行口语练习。'
  ].filter(Boolean).join('\n');
}

export function journal(state) {
  return {
    应用: '阿澈旅行英语 · 洛杉矶第 1 天',
    说明: '只含已自评的练习。重听是同次练习首播以后的播放，慢放也计入播放。用时为前台练习时间。',
    收藏: state.saved,
    待加强: weakList(state),
    练习记录: state.history.map(item => {
      const { lesson, turn, index } = units.get(item.key);
      return {
        句子编号: item.key, 场景: lesson.title, 第几句: index + 1,
        英文: turn.en, 任务: turn.goal, 关键表达: turn.phrase, 参考说法: turn.example,
        完成时间: new Date(item.at).toISOString(), 回练: item.review,
        播放: item.plays, 重听: Math.max(0, item.plays - 1), 慢放: item.slow,
        看翻译: item.translations, 看提示: item.hints, 看参考: item.examples, 跟读播放: item.shadow,
        用时秒: Math.round(item.ms / 1000), 自评: item.rating
      };
    })
  };
}
