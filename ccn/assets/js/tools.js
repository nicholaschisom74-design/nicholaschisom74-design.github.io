// Calculators, Glasgow Coma Scale, reference tables and search.
import { $, $$, esc, rich, state, save, view, toast, meta, reference } from './core.js';
import { CALCS } from './calc.js';

export function toolsHome() {
  view(`<h1>Calculators</h1><div class="note warn small">For learning. Verify every result against your orders, protocols and pharmacy before acting.</div>
  <div class="grid"><a class="card tile" href="#/tool/gcs"><h3>Glasgow Coma Scale</h3><div class="small mut">Tap each component</div></a>${CALCS.map(c => `<a class="card tile" href="#/tool/${c.id}"><h3>${c.t}</h3><div class="small mut">${c.f.map(f => f[1].replace(/ \(.*/, '')).join(', ')}</div></a>`).join('')}</div>`);
}

export function tool(id) {
  if (id === 'gcs') return gcs();
  const c = CALCS.find(c => c.id === id); if (!c) return toolsHome();
  const el = view(`<a href="#/tools">All calculators</a><h1 style="margin-top:12px">${c.t}</h1><form class="card">${c.f.map(([n, l, opts]) => `<label>${l}${opts ? `<select name="${n}">${opts.map(o => `<option>${o}</option>`).join('')}</select>` : `<input name="${n}" type="number" inputmode="decimal" step="any" min="0" required>`}</label>`).join('')}<button class="pri">Calculate</button></form><div id="out" aria-live="polite"></div>`);
  $('form', el).onsubmit = e => {
    e.preventDefault(); const v = {};
    for (const [k, x] of new FormData(e.target)) v[k] = isNaN(x) ? x : Number(x);
    const [a, b] = c.run(v);
    $('#out', el).innerHTML = /NaN|Infinity/.test(a + b) ? '<div class="note bad">Check the values. A result cannot be calculated.</div>' : `<div class="card"><div class="big">${esc(a)}</div><p class="mut">${esc(b)}</p></div>`;
    $('#out', el).scrollIntoView({ block: 'nearest' });
  };
}

function gcs() {
  const G = [['Eye opening', ['None', 'To pressure', 'To voice', 'Spontaneous']], ['Verbal', ['None', 'Sounds', 'Words', 'Confused', 'Oriented']], ['Motor', ['None', 'Extension', 'Abnormal flexion', 'Normal flexion (withdraws)', 'Localizes', 'Obeys commands']]];
  const s = [0, 0, 0];
  const el = view(`<a href="#/tools">All calculators</a><h1 style="margin-top:12px">Glasgow Coma Scale</h1>${G.map(([t, o], g) => `<div class="card"><h3>${t}</h3><div class="row">${o.map((x, i) => `<button data-g="${g}" data-v="${i + 1}" aria-pressed="false" class="opt">${i + 1}. ${x}</button>`).join('')}</div></div>`).join('')}<div class="card" aria-live="polite"><div class="big" id="total">Choose all three</div><p class="mut small">Record each component. If one cannot be tested, record why and do not report a total.</p></div>`);
  $$('[data-g]', el).forEach(b => b.onclick = () => { s[+b.dataset.g] = +b.dataset.v; $$(`[data-g="${b.dataset.g}"]`, el).forEach(x => x.setAttribute('aria-pressed', x === b)); if (s.every(Boolean)) $('#total', el).textContent = `GCS ${s[0] + s[1] + s[2]} (E${s[0]} V${s[1]} M${s[2]})`; });
}

const REF = { drugs: 'Drug reference', scores: 'Scores and classifications', checklists: 'Bedside checklists', values: 'Formulas and values', glossary: 'Glossary', reading: 'Further reading' };
const table = s => `<div class="scroll"><table class="stack"><thead><tr>${s.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${s.rows.map(r => `<tr>${r.map((x, i) => `<td data-l="${esc(s.cols[i])}">${rich(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${s.note ? `<p class="small mut">${rich(s.note)}</p>` : ''}`;

export async function ref(kind = 'drugs') {
  const R = await reference(); if (!REF[kind]) kind = 'drugs';
  const el = view(`<h1>${REF[kind]}</h1><div class="chips">${Object.entries(REF).map(([k, v]) => `<button data-k="${k}" aria-pressed="${k === kind}">${v}</button>`).join('')}</div>${['reading', 'checklists'].includes(kind) ? '' : '<input type="search" id="q" placeholder="Filter this page" aria-label="Filter this page">'}<div id="body" style="margin-top:12px"></div>`);
  $$('[data-k]', el).forEach(b => b.onclick = () => location.hash = '#/ref/' + b.dataset.k);
  const body = $('#body', el);
  const draw = (q = '') => {
    const hit = x => !q || x.toLowerCase().includes(q);
    if (kind === 'glossary') body.innerHTML = `<div class="card">${R.glossary.filter(g => hit(g.join(' '))).map(([t, d]) => `<p><b>${esc(t)}</b><br>${rich(d)}</p>`).join('') || 'No match.'}</div>`;
    else if (kind === 'reading') body.innerHTML = `<div class="note warn small">Check editions and years before citing.</div>` + R.reading.map(g => `<div class="card"><h3>${esc(g.h)}</h3>${g.items.map(i => `<p class="small">${rich(i)}</p>`).join('')}</div>`).join('');
    else if (kind === 'checklists') body.innerHTML = R.checklists.sections.map((s, i) => `<details class="card"><summary>${esc(s.h)}</summary>${s.rows.map((r, j) => `<label class="check"><input type="checkbox" data-c="${i}-${j}" ${state.checks[`${i}-${j}`] ? 'checked' : ''}><span><b>${rich(r[0])}</b><br>${rich(r[1])}<br><span class="small mut">Escalate: ${rich(r[2])}</span></span></label>`).join('')}<p><button data-clear="${i}">Clear ticks</button></p></details>`).join('') + '<p class="small mut">Ticks are a study aid and are not a patient record.</p>';
    else {
      const d = R[kind];
      body.innerHTML = `<div class="note warn small">${rich(d.intro)}</div>` + d.sections.map(s => ({ ...s, rows: s.rows.filter(r => hit(r.join(' ') + ' ' + s.h)) })).filter(s => s.rows.length).map(s => `<details class="card" ${q ? 'open' : ''}><summary>${esc(s.h)}</summary>${table(s)}</details>`).join('') || 'No match.';
    }
    $$('[data-c]', body).forEach(c => c.onchange = () => { if (c.checked) state.checks[c.dataset.c] = 1; else delete state.checks[c.dataset.c]; save(); });
    $$('[data-clear]', body).forEach(b => b.onclick = () => $$('input', b.closest('details')).forEach(c => { c.checked = false; delete state.checks[c.dataset.c]; save(); }));
  };
  draw(); $('#q', el)?.addEventListener('input', e => draw(e.target.value.trim().toLowerCase()));
}

export async function search() {
  const M = await meta(), R = await reference();
  const items = [...M.parts.flatMap(p => p.chapters.map(c => ({ k: 'Chapter ' + c.num, t: c.title, d: c.topic, h: '#/chapter/' + c.num }))),
    ...M.parts.flatMap(p => p.chapters.flatMap(c => c.figs.map(f => ({ k: 'Figure', t: f.t, d: c.title, h: '#/chapter/' + c.num })))),
    ...R.drugs.sections.flatMap(s => s.rows.map(r => ({ k: 'Drug', t: r[0], d: `${r[1]}. ${r[2]}`, h: '#/ref/drugs' }))),
    ...R.glossary.map(([t, d]) => ({ k: 'Term', t, d, h: '#/ref/glossary' })),
    ...CALCS.map(c => ({ k: 'Calculator', t: c.t, d: '', h: '#/tool/' + c.id }))];
  const el = view(`<h1>Search</h1><input type="search" id="q" placeholder="Try norepinephrine, ARDS, sodium" aria-label="Search"><div id="out" style="margin-top:12px"></div>`);
  $('#q', el).oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    const hits = q.length < 2 ? [] : items.filter(i => (i.t + ' ' + i.d).toLowerCase().includes(q)).sort((a, b) => b.t.toLowerCase().includes(q) - a.t.toLowerCase().includes(q)).slice(0, 40);
    $('#out', el).innerHTML = hits.length ? `<div class="card"><ul class="list">${hits.map(i => `<li><a class="item" href="${i.h}"><span><span class="kicker">${i.k}</span><br><b>${rich(i.t)}</b><br><span class="small mut">${rich(i.d)}</span></span></a></li>`).join('')}</ul></div>` : (q.length < 2 ? '' : 'No match.');
  };
  $('#q', el).focus();
}
