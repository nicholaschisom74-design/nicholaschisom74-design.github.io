// Shared helpers: DOM, storage, data loading, progress model.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
export const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

const KEY = 'ccn-study-v1';
const blank = () => ({ seen: {}, marks: {}, cards: {}, exams: [], days: {}, checks: {}, cases: {}, plan: null, theme: null, live: null });
export let state = blank();
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* storage unavailable */ }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage unavailable */ } }
export function replaceState(obj) { state = Object.assign(blank(), obj); save(); }
export function touchDay(n = 1) { const t = today(); state.days[t] = (state.days[t] || 0) + n; }
export function streak() { let n = 0; const d = new Date(); if (!state.days[today(d)]) d.setDate(d.getDate() - 1); while (state.days[today(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
export function record(q, correct) { const s = state.seen[q.id] || [0, 0, 0]; state.seen[q.id] = [s[0] + 1, s[1] + (correct ? 1 : 0), correct ? 1 : 0]; touchDay(); save(); }
export const isRight = (q, picks) => picks.length === q.a.length && picks.every(p => q.a.includes(p));

let metaP, refP; const partP = {};
const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
export const meta = () => metaP ||= get('data/meta.json');
export const reference = () => refP ||= get('data/reference.json');
export const part = n => partP[n] ||= get(`data/part-${String(n).padStart(2, '0')}.json`);
export const allParts = async () => Promise.all((await meta()).parts.map(p => part(p.n)));
export async function chapterMeta(num) { for (const p of (await meta()).parts) { const c = p.chapters.find(c => c.num === num); if (c) return { ...c, part: p }; } return null; }
export async function chapterData(num) { const c = await chapterMeta(num); return (await part(c.part.n)).chapters.find(x => x.num === num); }
export async function allQuestions() { return (await allParts()).flatMap(p => p.chapters.flatMap(c => c.questions)); }
export async function allCards() { return (await allParts()).flatMap(p => p.chapters.flatMap(c => c.cards)); }

export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 1800); }
export function view(html) { const m = $('#main'); m.innerHTML = html; window.scrollTo(0, 0); return m; }
export function figureDialog(n, title) {
  const d = document.createElement('dialog');
  d.innerHTML = `<div class="row"><b class="small">${esc(title)}</b><button>Close</button></div><div class="zoom"><img src="figures/f${String(n).padStart(2, '0')}.webp" alt="${esc(title)}"></div>`;
  document.body.append(d); $('button', d).onclick = () => d.close(); d.onclose = () => d.remove(); d.showModal();
}
export const figCard = f => `<button class="card fig" data-fig="${f.n}" data-t="${esc(f.t)}"><img loading="lazy" src="figures/t${String(f.n).padStart(2, '0')}.webp" alt=""><span>${esc(f.t)}</span></button>`;
export const bindFigs = el => $$('[data-fig]', el).forEach(b => b.onclick = () => figureDialog(+b.dataset.fig, b.dataset.t));
