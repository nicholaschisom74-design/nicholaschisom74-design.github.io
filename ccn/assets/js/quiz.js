// Practice sessions and timed mock exams.
import { $, $$, esc, rich, pct, shuffle, state, save, record, isRight, view, toast, meta, part, allQuestions, chapterData, today, touchDay } from './core.js';

export const MOCKS = 12;
let timer = null;
export function stopTimer() { clearInterval(timer); timer = null; }

// Each mock holds two questions from every chapter; no question appears in two mocks.
export async function mockQuestions(n) {
  const qs = (await allQuestions()).filter(q => !q.book);
  return qs.filter((q, i) => i % MOCKS === n - 1);
}
const byId = async ids => { const m = new Map((await allQuestions()).map(q => [q.id, q])); return ids.map(i => m.get(i)).filter(Boolean); };

export async function practiceHome() {
  const M = await meta();
  const taken = n => { const e = state.exams.filter(e => e.mock === n); return e.length ? `Best ${Math.max(...e.map(x => x.score))}%` : 'Not taken'; };
  const missed = Object.values(state.seen).filter(s => !s[2]).length, marked = Object.keys(state.marks).length;
  const el = view(`<h1>Practice and exams</h1><p class="mut">${M.totals.q.toLocaleString()} questions with explained answers.</p>
  ${state.live ? `<div class="note warn row end"><span><b>${esc(state.live.title)}</b> is in progress.</span><span class="row"><a class="btn pri" href="#/exam">Resume</a><button id="drop">Discard</button></span></div>` : ''}
  <h2>Mock exams</h2><p class="small mut">104 questions each, two from every chapter, 125 minutes. Answers show after you submit.</p>
  <div class="grid">${Array.from({ length: MOCKS }, (_, i) => `<a class="card tile" href="#" data-mock="${i + 1}"><div class="kicker">Mock ${i + 1}</div><h3>Full exam ${i + 1}</h3><div class="small mut">${taken(i + 1)}</div></a>`).join('')}</div>
  <h2>Build your own session</h2>
  <form class="card" id="build">
   <label>Topic<select name="scope"><option value="all">All chapters</option>${M.parts.map(p => `<optgroup label="Part ${p.rom}. ${esc(p.title)}"><option value="p${p.n}">All of Part ${p.rom}</option>${p.chapters.map(c => `<option value="c${c.num}">${c.num}. ${esc(c.title)}</option>`).join('')}</optgroup>`).join('')}</select></label>
   <div class="grid two"><label>Questions<select name="n"><option>10</option><option selected>25</option><option>50</option><option>100</option><option>150</option></select></label>
   <label>Mode<select name="mode"><option value="study">Study (instant answers)</option><option value="exam">Exam (timed)</option></select></label>
   <label>Pool<select name="pool"><option value="any">Any question</option><option value="new">Unseen only</option><option value="missed">Missed (${missed})</option><option value="marked">Bookmarked (${marked})</option><option value="sata">Select all that apply</option><option value="book">Book review questions</option></select></label>
   <label>Level<select name="d"><option value="0">All levels</option><option value="1">Foundation</option><option value="2">Applied</option><option value="3">Advanced</option></select></label></div>
   <button class="pri">Start session</button></form>
  ${state.exams.length ? `<h2>Recent results</h2><div class="card"><ul class="list">${state.exams.slice(-8).reverse().map(e => `<li class="row end" style="padding:10px 0"><span>${esc(e.title)}<br><span class="small mut">${e.date}</span></span><b>${e.score}%</b></li>`).join('')}</ul></div>` : ''}`);
  $('#drop', el)?.addEventListener('click', () => { state.live = null; save(); practiceHome(); });
  $$('[data-mock]', el).forEach(a => a.onclick = async e => { e.preventDefault(); const n = +a.dataset.mock; start(await mockQuestions(n), { title: `Mock exam ${n}`, exam: true, mock: n, minutes: 125 }); });
  $('#build', el).onsubmit = async e => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
    let qs = await allQuestions();
    if (f.scope[0] === 'c') qs = qs.filter(q => q.ch === +f.scope.slice(1));
    if (f.scope[0] === 'p') { const set = new Set(M.parts[+f.scope.slice(1) - 1].chapters.map(c => c.num)); qs = qs.filter(q => set.has(q.ch)); }
    const pools = { new: q => !state.seen[q.id], missed: q => state.seen[q.id] && !state.seen[q.id][2], marked: q => state.marks[q.id], sata: q => q.m, book: q => q.book };
    if (pools[f.pool]) qs = qs.filter(pools[f.pool]);
    if (+f.d) qs = qs.filter(q => q.d === +f.d);
    if (!qs.length) return toast('No questions match those choices');
    qs = shuffle(qs).slice(0, +f.n);
    start(qs, { title: f.mode === 'exam' ? 'Custom exam' : 'Study session', exam: f.mode === 'exam', minutes: Math.ceil(qs.length * 1.2) });
  };
}

export async function chapterQuiz(num) {
  const c = await chapterData(num);
  start(shuffle(c.questions), { title: `Chapter ${num} quiz`, exam: false });
}

export function start(qs, o) {
  state.live = { title: o.title, exam: o.exam, mock: o.mock || null, end: o.exam ? Date.now() + o.minutes * 60000 : null, ids: qs.map(q => q.id), order: qs.map(q => shuffle(q.o.map((_, i) => i))), picks: {}, checked: {}, flags: {}, i: 0 };
  save(); if (location.hash === '#/exam') runner(); else location.hash = '#/exam';
}

export async function runner() {
  stopTimer();
  const L = state.live; if (!L) { location.hash = '#/practice'; return; }
  const qs = await byId(L.ids);
  const draw = () => {
    const q = qs[L.i], picks = L.picks[q.id] || [], done = !!L.checked[q.id];
    const el = view(`<div class="qtop"><div class="row end"><b class="small">${esc(L.title)}: ${L.i + 1} of ${qs.length}</b><span class="row"><b id="clock" class="small"></b><button id="quit" class="small">${L.exam ? 'Submit' : 'Finish'}</button></span></div><div class="bar"><i style="width:${pct(L.i + 1, qs.length)}%"></i></div></div>
    <div class="card"><div class="kicker">Chapter ${q.ch}, ${esc(q.c)}${q.m ? ', select all that apply' : ''}</div><p class="stem">${rich(q.q)}</p>
    ${L.order[L.i].map((oi, k) => { let cls = q.m ? 'opt sq' : 'opt'; if (done) { if (q.a.includes(oi)) cls += ' right'; else if (picks.includes(oi)) cls += ' wrong'; } return `<button class="${cls}" data-o="${oi}" aria-pressed="${picks.includes(oi)}" ${done ? 'disabled' : ''}><i>${'ABCDE'[k]}</i><span>${rich(q.o[oi])}</span></button>`; }).join('')}
    ${done ? `<div class="note ${isRight(q, picks) ? 'ok' : 'bad'}"><b>${isRight(q, picks) ? 'Correct.' : 'Not quite.'}</b> ${rich(q.e)}</div>` : ''}
    <div class="row end"><span class="row"><button id="mark">${state.marks[q.id] ? '★ Saved' : '☆ Bookmark'}</button>${L.exam ? `<button id="flag">${L.flags[q.id] ? 'Unflag' : 'Flag'}</button>` : ''}</span>${!L.exam && !done ? `<button class="pri" id="check" ${picks.length ? '' : 'disabled'}>Check answer</button>` : ''}</div></div>
    <div class="row end"><button id="prev" ${L.i ? '' : 'disabled'}>Previous</button><button id="next" class="${L.exam || done ? 'pri' : ''}">${L.i < qs.length - 1 ? 'Next' : (L.exam ? 'Submit' : 'See results')}</button></div>
    <details><summary>Question list</summary><div class="navgrid">${qs.map((x, i) => `<button data-i="${i}" class="${(L.picks[x.id] || []).length ? 'done' : ''} ${L.flags[x.id] ? 'flag' : ''} ${i === L.i ? 'cur' : ''}">${i + 1}</button>`).join('')}</div></details>`);
    $$('[data-o]', el).forEach(b => b.onclick = () => {
      const o = +b.dataset.o; let p = L.picks[q.id] || [];
      p = q.m ? (p.includes(o) ? p.filter(x => x !== o) : [...p, o]) : [o];
      L.picks[q.id] = p; save();
      $$('[data-o]', el).forEach(x => x.setAttribute('aria-pressed', p.includes(+x.dataset.o)));
      const c = $('#check', el); if (c) c.disabled = !p.length;
    });
    $('#check', el)?.addEventListener('click', () => { L.checked[q.id] = 1; record(q, isRight(q, picks.length ? picks : L.picks[q.id])); const y = scrollY; draw(); scrollTo(0, y); });
    $('#mark', el).onclick = e => { if (state.marks[q.id]) delete state.marks[q.id]; else state.marks[q.id] = 1; save(); e.target.textContent = state.marks[q.id] ? '★ Saved' : '☆ Bookmark'; };
    $('#flag', el)?.addEventListener('click', () => { if (L.flags[q.id]) delete L.flags[q.id]; else L.flags[q.id] = 1; save(); draw(); });
    $('#prev', el).onclick = () => { L.i--; save(); draw(); };
    $('#next', el).onclick = () => { if (L.i < qs.length - 1) { L.i++; save(); draw(); } else submit(); };
    $('#quit', el).onclick = () => submit();
    $$('[data-i]', el).forEach(b => b.onclick = () => { L.i = +b.dataset.i; save(); draw(); });
    tick();
  };
  const tick = () => {
    if (!L.end || state.live !== L) return;
    const s = Math.max(0, Math.round((L.end - Date.now()) / 1000)), c = $('#clock');
    if (c) c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (!s) submit(true);
  };
  function submit(timeUp) {
    if (state.live !== L) return;
    const open = qs.filter(q => !(L.picks[q.id] || []).length).length;
    if (!timeUp && L.exam && !confirm(open ? `${open} questions are unanswered. Submit anyway?` : 'Submit your exam?')) return;
    stopTimer();
    const answered = qs.filter(q => (L.picks[q.id] || []).length);
    if (L.exam) qs.forEach(q => record(q, isRight(q, L.picks[q.id] || [])));
    else answered.filter(q => !L.checked[q.id]).forEach(q => record(q, isRight(q, L.picks[q.id])));
    const scored = L.exam ? qs : answered;
    state.live = null;
    if (!scored.length) { save(); location.hash = '#/practice'; return; }
    const right = scored.filter(q => isRight(q, L.picks[q.id] || [])).length, score = pct(right, scored.length);
    state.exams.push({ title: L.title, mock: L.mock, score, right, n: scored.length, date: today() });
    state.exams = state.exams.slice(-60); touchDay(0); save();
    results(L, scored, right, score);
  }
  draw();
  if (L.end) timer = setInterval(tick, 1000);
}

async function results(L, qs, right, score) {
  const M = await meta();
  const rows = M.parts.map(p => { const set = new Set(p.chapters.map(c => c.num)), x = qs.filter(q => set.has(q.ch)); return { p, n: x.length, r: x.filter(q => isRight(q, L.picks[q.id] || [])).length }; }).filter(x => x.n);
  const wrong = qs.filter(q => !isRight(q, L.picks[q.id] || []));
  const review = list => list.map(q => `<div class="card"><div class="kicker">Chapter ${q.ch}</div><p class="stem">${rich(q.q)}</p>${q.o.map((o, i) => `<div class="opt btn ${q.a.includes(i) ? 'right' : (L.picks[q.id] || []).includes(i) ? 'wrong' : ''}"><i>${q.a.includes(i) ? '✓' : (L.picks[q.id] || []).includes(i) ? '✕' : ''}</i><span>${rich(o)}</span></div>`).join('')}<div class="note">${rich(q.e)}</div></div>`).join('');
  const el = view(`<h1>${esc(L.title)}</h1><div class="card"><div class="result">${score}%</div><p>${right} of ${qs.length} correct.</p><p class="mut small">${score >= 85 ? 'Strong result. Keep the weaker parts below warm.' : score >= 70 ? 'Solid base. Review the rationales for what you missed.' : 'Review the key points for your weakest parts, then try again.'}</p></div>
  <div class="card"><h3>By part</h3>${rows.map(x => `<div style="margin:10px 0"><div class="row end small"><span>${x.p.rom}. ${esc(x.p.title)}</span><b>${x.r}/${x.n}</b></div><div class="bar"><i style="width:${pct(x.r, x.n)}%"></i></div></div>`).join('')}</div>
  <div class="row"><a class="btn pri" href="#/practice">Back to practice</a>${wrong.length ? '<button id="w">Review missed</button>' : ''}<button id="a">Review all</button></div><div id="rev" style="margin-top:14px"></div>`);
  $('#w', el)?.addEventListener('click', () => $('#rev', el).innerHTML = review(wrong));
  $('#a', el).onclick = () => $('#rev', el).innerHTML = review(qs);
}
