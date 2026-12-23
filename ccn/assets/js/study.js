// Home, chapters, unfolding cases, figures, study planner and progress.
import { $, $$, esc, rich, pct, shuffle, state, save, replaceState, streak, today, view, toast, meta, part, allParts, chapterData, chapterMeta, figCard, bindFigs, touchDay } from './core.js';

const ECG = '<svg viewBox="0 0 600 42" preserveAspectRatio="none" aria-hidden="true"><path fill="none" stroke="#fff" stroke-width="2" d="M0 26H90l10-8 10 8h18l8-22 10 34 8-12h30l12-10 14 10h90l10-8 10 8h18l8-22 10 34 8-12h30l12-10 14 10H600"/></svg>';
const answered = () => Object.keys(state.seen).length;
const correct = () => Object.values(state.seen).filter(s => s[2]).length;

function planToday(M) {
  const chs = M.parts.flatMap(p => p.chapters), P = state.plan;
  const done = P.done || {}, left = chs.filter(c => !done[c.num]);
  const days = Math.max(1, Math.ceil((new Date(P.date) - new Date(today())) / 864e5));
  return { left, days, per: Math.ceil(left.length / days), next: left.slice(0, Math.ceil(left.length / days)) };
}

export async function home() {
  const M = await meta(), p = state.plan && planToday(M);
  view(`<section class="hero"><div class="kicker" style="color:#99f6e4">Reader companion</div><h1>${esc(M.title)}</h1><p>Exams, flashcards, unfolding cases and bedside tools. Built for your phone and tablet.</p>
  <div class="row"><a class="btn" href="#/practice">Start practising</a><a class="btn ghost" href="#/chapters">Browse chapters</a></div>${ECG}</section>
  <div class="grid two"><div class="card stat"><b>${M.totals.q.toLocaleString()}</b><span class="small mut">exam questions</span></div><div class="card stat"><b>${(M.totals.c + 134).toLocaleString()}</b><span class="small mut">flashcards and terms</span></div>
  <div class="card stat"><b>${answered()}</b><span class="small mut">questions you have tried</span></div><div class="card stat"><b>${streak()}</b><span class="small mut">day streak</span></div></div>
  ${state.live ? `<div class="note warn row end"><span><b>${esc(state.live.title)}</b> is waiting.</span><a class="btn pri" href="#/exam">Resume</a></div>` : ''}
  ${p ? `<div class="card"><div class="kicker">Today's plan</div><h3>${p.left.length ? `${p.per} chapter${p.per > 1 ? 's' : ''} today, ${p.days} day${p.days > 1 ? 's' : ''} left` : 'Every chapter reviewed'}</h3><ul class="list">${p.next.slice(0, 4).map(c => `<li><a class="item" href="#/chapter/${c.num}"><span class="num">${c.num}</span><span>${esc(c.title)}</span></a></li>`).join('')}</ul></div>` : ''}
  <div class="grid">
   ${[['#/practice', 'Mock exams', '12 full exams and a session builder'], ['#/cards', 'Flashcards', 'Spaced review and swipe'], ['#/cases', 'Unfolding cases', 'Decide as the patient changes'], ['#/tools', 'Calculators', 'MAP, drips, gases, GCS and more'], ['#/ref/drugs', 'Drug reference', 'Doses and nursing cautions'], ['#/ref/scores', 'Scores', 'GCS, RASS, CAM-ICU, SOFA'], ['#/ref/checklists', 'Bedside checklists', 'Tick as you go'], ['#/figures', 'Figure library', '61 full color figures'], ['#/plan', 'Study planner', 'Spread the chapters to your date'], ['#/progress', 'My progress', 'Weak areas and backup']].map(([h, t, d]) => `<a class="card tile" href="${h}"><h3>${t}</h3><div class="small mut">${d}</div></a>`).join('')}
  </div>
  <div class="note warn small"><b>For study only.</b> ${esc(M.disclaimer.replace('This book is', 'This site is'))}</div>
  <p class="small mut">Tip for iPhone and iPad: in Safari, tap Share, then Add to Home Screen.</p>`);
}

export async function chapters() {
  const M = await meta();
  view(`<h1>Chapters</h1>${M.parts.map(p => `<h2>Part ${p.rom}. ${esc(p.title)}</h2><p class="small mut">${esc(p.tagline)}</p><div class="card"><ul class="list">${p.chapters.map(c => `<li><a class="item" href="#/chapter/${c.num}"><span class="num">${c.num}</span><span>${esc(c.title)}<br><span class="small mut">${esc(c.topic)}</span></span></a></li>`).join('')}</ul></div>`).join('')}`);
}

export async function chapter(num) {
  const m = await chapterMeta(num), c = await chapterData(num);
  const seen = c.questions.filter(q => state.seen[q.id]);
  const el = view(`<a href="#/chapters">All chapters</a><div class="kicker" style="margin-top:12px">Part ${m.part.rom}, Chapter ${num}</div><h1>${esc(m.title)}</h1><p class="mut">${esc(m.topic)}</p>
  <div class="row"><button class="pri" id="quiz">Quiz (${m.nq})</button><a class="btn" href="#/deck/c${num}">Flashcards (${m.nc})</a><button id="done">${state.plan?.done?.[num] ? '✓ Reviewed' : 'Mark reviewed'}</button></div>
  <p class="small mut">${seen.length ? `You have tried ${seen.length} questions; ${pct(seen.filter(q => state.seen[q.id][2]).length, seen.length)}% right on the latest try.` : ''}</p>
  <div class="card"><h3>Learning objectives</h3><ul>${c.obj.map(x => `<li>${rich(x)}</li>`).join('')}</ul></div>
  <div class="card"><h3>Key points</h3><ul>${c.kp.map(x => `<li>${rich(x)}</li>`).join('')}</ul></div>
  ${m.figs.length ? `<h2>Figures</h2><div class="grid">${m.figs.map(figCard).join('')}</div>` : ''}`);
  bindFigs(el);
  $('#quiz', el).onclick = async () => (await import('./quiz.js')).chapterQuiz(num);
  $('#done', el).onclick = e => { state.plan ||= { date: today(), done: {} }; state.plan.done ||= {}; if (state.plan.done[num]) delete state.plan.done[num]; else state.plan.done[num] = 1; save(); e.target.textContent = state.plan.done[num] ? '✓ Reviewed' : 'Mark reviewed'; };
}

export async function figures() {
  const M = await meta();
  const el = view(`<h1>Figure library</h1><p class="mut">Tap a figure to enlarge, then pinch to zoom.</p>${M.parts.map(p => `<h2>${p.rom}. ${esc(p.title)}</h2><div class="grid">${p.chapters.flatMap(c => c.figs).map(figCard).join('')}</div>`).join('')}`);
  bindFigs(el);
}

export async function cases() {
  const M = await meta(), P = await allParts();
  view(`<h1>Unfolding cases</h1><p class="mut">Invented patients for practice. Each case changes as you make decisions.</p>${P.map((p, i) => p.cases.length ? `<h2>${M.parts[i].rom}. ${esc(M.parts[i].title)}</h2><div class="grid">${p.cases.map((c, k) => { const s = state.cases[`${i + 1}-${k}`]; return `<a class="card tile" href="#/case/${i + 1}-${k}"><div class="kicker">Chapter ${c.ch}</div><h3>${esc(c.title)}</h3><div class="small mut">${s != null ? `Last score ${s}/${c.steps.length}` : `${c.steps.length} decisions`}</div></a>`; }).join('')}</div>` : '').join('')}`);
}

export async function caseRun(key) {
  const [pn, k] = key.split('-').map(Number), c = (await part(pn)).cases[k];
  let step = 0, score = 0;
  const el = view(`<a href="#/cases">All cases</a><h1 style="margin-top:12px">${esc(c.title)}</h1><div class="card"><p>${rich(c.intro)}</p></div><div id="steps"></div>`);
  const next = () => {
    const box = document.createElement('div');
    if (step >= c.steps.length) {
      state.cases[key] = score; touchDay(); save();
      box.innerHTML = `<div class="card"><div class="big">${score} of ${c.steps.length}</div><h3>Debrief</h3><p>${rich(c.debrief)}</p><div class="row"><a class="btn pri" href="#/cases">More cases</a><a class="btn" href="#/chapter/${c.ch}">Review chapter ${c.ch}</a></div></div>`;
      $('#steps', el).append(box); return;
    }
    const s = c.steps[step];
    box.innerHTML = `<div class="card"><div class="kicker">Update ${step + 1} of ${c.steps.length}</div><p>${rich(s.update)}</p><p class="stem">${rich(s.q)}</p>${shuffle(s.o.map((_, i) => i)).map((i, n) => `<button class="opt" data-o="${i}"><i>${'ABCD'[n]}</i><span>${rich(s.o[i])}</span></button>`).join('')}<div class="fb"></div></div>`;
    $('#steps', el).append(box);
    $$('[data-o]', box).forEach(b => b.onclick = () => {
      const pick = +b.dataset.o; if (pick === s.a) score++;
      $$('[data-o]', box).forEach(x => { x.disabled = true; if (+x.dataset.o === s.a) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      $('.fb', box).innerHTML = `<div class="note ${pick === s.a ? 'ok' : 'bad'}">${rich(s.e)}</div><button class="pri">${step < c.steps.length - 1 ? 'Continue' : 'Finish case'}</button>`;
      $('.fb button', box).onclick = e => { e.target.remove(); step++; next(); $('#steps', el).lastElementChild.scrollIntoView({ behavior: 'smooth' }); };
    });
  };
  next();
}

export async function planner() {
  const M = await meta(), total = M.parts.flatMap(p => p.chapters).length;
  const P = state.plan, info = P && planToday(M);
  const el = view(`<h1>Study planner</h1><div class="card"><label>Exam or target date<input type="date" id="d" min="${today()}" value="${P?.date || ''}"></label><button class="pri" id="s">Save plan</button></div>
  ${P ? `<div class="card"><h3>${total - info.left.length} of ${total} chapters reviewed</h3><div class="bar"><i style="width:${pct(total - info.left.length, total)}%"></i></div><p class="mut small">About ${info.per} chapters a day over ${info.days} days. Mark a chapter reviewed on its page. Keep the last days for mock exams.</p><ul class="list">${info.next.map(c => `<li><a class="item" href="#/chapter/${c.num}"><span class="num">${c.num}</span><span>${esc(c.title)}</span></a></li>`).join('')}</ul></div>` : ''}`);
  $('#s', el).onclick = () => { const d = $('#d', el).value; if (!d) return toast('Choose a date first'); state.plan = { date: d, done: P?.done || {} }; save(); planner(); };
}

export async function progress() {
  const M = await meta(), P = await allParts();
  const rows = P.map((p, i) => { const q = p.chapters.flatMap(c => c.questions), s = q.filter(q => state.seen[q.id]); return { m: M.parts[i], n: q.length, s: s.length, r: s.filter(q => state.seen[q.id][2]).length }; });
  const chs = P.flatMap(p => p.chapters).map(c => { const s = c.questions.filter(q => state.seen[q.id]); return { num: c.num, s: s.length, a: pct(s.filter(q => state.seen[q.id][2]).length, s.length) }; }).filter(c => c.s >= 5 && c.a < 80).sort((a, b) => a.a - b.a).slice(0, 5);
  const titles = Object.fromEntries(M.parts.flatMap(p => p.chapters).map(c => [c.num, c.title]));
  const el = view(`<h1>My progress</h1><p class="small mut">Saved only in this browser on this device.</p>
  <div class="grid two"><div class="card stat"><b>${answered()}</b><span class="small mut">tried</span></div><div class="card stat"><b>${pct(correct(), answered())}%</b><span class="small mut">right, latest try</span></div><div class="card stat"><b>${state.exams.length}</b><span class="small mut">sessions</span></div><div class="card stat"><b>${streak()}</b><span class="small mut">day streak</span></div></div>
  ${chs.length ? `<div class="card"><h3>Weakest chapters</h3><ul class="list">${chs.map(c => `<li><a class="item" href="#/chapter/${c.num}"><span class="num">${c.num}</span><span>${esc(titles[c.num])}<br><span class="small mut">${c.a}% right</span></span></a></li>`).join('')}</ul></div>` : ''}
  <div class="card"><h3>Coverage by part</h3>${rows.map(x => `<div style="margin:12px 0"><div class="row end small"><span>${x.m.rom}. ${esc(x.m.title)}</span><span>${x.s}/${x.n}${x.s ? `, ${pct(x.r, x.s)}% right` : ''}</span></div><div class="bar"><i style="width:${pct(x.s, x.n)}%"></i></div></div>`).join('')}</div>
  <div class="card"><h3>Backup</h3><p class="small mut">Move your progress to another device, or keep a copy.</p><div class="row"><button id="ex">Export</button><label class="btn" style="margin:0">Import<input type="file" id="im" accept="application/json,.json" hidden></label><button id="rs">Reset</button></div></div>`);
  $('#ex', el).onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' })); a.download = `icu-study-progress-${today()}.json`; a.click(); };
  $('#im', el).onchange = async e => { try { const o = JSON.parse(await e.target.files[0].text()); if (!o || typeof o.seen !== 'object') throw 0; replaceState(o); toast('Progress imported'); progress(); } catch { toast('That file could not be read'); } };
  $('#rs', el).onclick = () => { if (confirm('Erase all progress on this device?')) { replaceState({}); progress(); } };
}
