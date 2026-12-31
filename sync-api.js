// Build-time pins only. Empty means no pairing and no sync network traffic.
// Changing receiver requires a fresh pairing. Neither URL nor token is user input.
const RECEIVER = 'https://uyexigtzcjutrxftmbwb.supabase.co/rest/v1/rpc/';
const PUBLIC_KEY = 'sb_publishable_Oy7vdF4ZF5Ir2hXABJT-Ng_APXyafZF';
const APP = 'https://wsccc.github.io/ache-travel-english/';
const validPin = /^https:\/\/[a-z0-9]+\.supabase\.co\/rest\/v1\/rpc\/$/;
export const audience = RECEIVER;
export function allowedHere() {
  if (!validPin.test(RECEIVER) || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(PUBLIC_KEY) ||
      !window.isSecureContext) return false;
  const page = new URL(window.location.href);
  return page.origin + page.pathname === APP || page.origin + page.pathname === APP + 'index.html';
}

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
export const tokenOK = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
export function normalizeCode(value) {
  if (typeof value !== 'string' || value.length > 48 || /[^A-Fa-f0-9 \t\n\r-]/.test(value)) return '';
  const normalized = value.replace(/[\s-]/g,'').toUpperCase();
  return /^[0-9A-F]{20}$/.test(normalized) ? normalized : '';
}
export function localDay(date) {
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
}
function dayOK(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day+'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === day;
}
export function newID() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = 0x40 | (bytes[6] & 15);
  bytes[8] = 0x80 | (bytes[8] & 63);
  return [...bytes].map((b,i) => ([4,6,8,10].includes(i) ? '-' : '') + b.toString(16).padStart(2,'0')).join('');
}

const integer = (v,max) => Number.isSafeInteger(v) && v >= 0 && v <= max;
const counter = v => integer(v,10000);
// Project twice. Even an unexpected field in a stored row must never leave this browser.
export function wireEvent(data) {
  if (!data || typeof data !== 'object') return null;
  const {id,lesson,turn,rating,day,seconds,plays,slow,hints,translations} = data;
  if (typeof id !== 'string' || !uuid.test(id) || !['airport','cafe','hotel'].includes(lesson) ||
      !integer(turn,3) || !['顺利接上','没听清','不会回'].includes(rating) || !dayOK(day) ||
      !integer(seconds,86400) || ![plays,slow,hints,translations].every(counter)) return null;
  return {id,lesson,turn,rating,day,seconds,plays,slow,hints,translations};
}

async function post(path,body,controller) {
  if (!allowedHere() || controller.signal.aborted) return {error:'disabled'};
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const headers = {'Content-Type':'application/json','Accept':'application/json',apikey:PUBLIC_KEY};
    const url = RECEIVER + path;
    const response = await fetch(url, {method:'POST', headers, body:JSON.stringify(body),
      signal:controller.signal, credentials:'omit', redirect:'error', referrerPolicy:'no-referrer',
      cache:'no-store', mode:'cors'});
    if (response.redirected || response.url !== url) return {error:'retry'};
    if (response.status === 429) return {error:'limit'};
    if (!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) {
      return {error:'retry'};
    }
    const raw = await response.text();
    if (raw.length > 2048) return {error:'retry'};
    const data = JSON.parse(raw);
    if (data?.ok === false && ['unauthorized','invalid','conflict','limit'].includes(data.error)) {
      return {error:data.error};
    }
    if (response.status === 401 || response.status === 403) return {error:'unauthorized'};
    if (!response.ok || data?.ok !== true) return {error:'retry'};
    return {data};
  } catch {
    return {error:'retry'};
  } finally {
    clearTimeout(timeout);
  }
}

export async function exchange(code,controller) {
  const p_code = normalizeCode(code);
  if (!p_code) return {error:'invalid'};
  const {data,error} = await post('travel_pair',{p_code},controller);
  if (error) return {error};
  return tokenOK(data?.token) && Object.keys(data).length===2 ? {token:data.token} : {error:'retry'};
}

function confirmed(data,id) {
  return data?.ok===true && data.id===id && Object.keys(data).length===2 ? 'ok' : 'retry';
}

export async function deliver(item,token,controller) {
  const event = wireEvent(item);
  if (!event || !tokenOK(token)) return 'invalid';
  const {data,error} = await post('travel_events',{p_token:token,p_event:event},controller);
  if (error) return error;
  return confirmed(data,event.id);
}

export const maxClip = 1048576;
export function clipFormat(blob) {
  if (!(blob instanceof Blob) || !blob.size || blob.size > maxClip) return '';
  const mime = blob.type.split(';')[0].trim().toLowerCase();
  return ['audio/mp4','audio/webm','audio/ogg'].includes(mime) ? mime : '';
}

export async function deliverClip(clip,token,controller,stillAllowed) {
  const id = clip?.id, mime = clipFormat(clip?.blob);
  if (!mime || typeof id !== 'string' || !uuid.test(id) || !tokenOK(token)) return 'invalid';
  try {
    const bytes = new Uint8Array(await clip.blob.arrayBuffer());
    if (!bytes.length || bytes.length > maxClip) return 'invalid';
    const parts = [];
    for (let i=0; i<bytes.length; i+=8192) parts.push(String.fromCharCode(...bytes.subarray(i,i+8192)));
    // Reading the Blob was asynchronous. A peer may have revoked consent in
    // the meantime, even before this page receives a storage event.
    if (!stillAllowed() || controller.signal.aborted) return 'cancelled';
    const {data,error} = await post('travel_clip',{
      p_token:token,p_id:id,p_mime:mime,p_audio:btoa(parts.join(''))
    },controller);
    if (error) return error;
    return confirmed(data,id);
  } catch { return 'retry'; }
}
