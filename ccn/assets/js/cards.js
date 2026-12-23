// Flashcards with a simple spaced-repetition schedule.
import { $, $$, esc, rich, shuffle, state, save, view, meta, reference, allCards, chapterData, part, today, touchDay } from './core.js';

const GAPS = [0, 1, 3, 7, 16, 35];
const due = id => { const c = state.cards[id]; return !c || c[1] <= today(); };
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return today(d); };
export function schedule(id, rating) { // 0 again, 1 good, 2 easy
  const box = rating === 0 ? 0 : Math.min(5, (state.cards[id]?.[0] || 0) + (rating === 2 ? 2 : 1));
  state.cards[id] = [box, addDays(GAPS[box])]; touchDay(); save();
}
async function glossaryCards() { return (await reference()).glossary.map(([f, b], i) => ({ id: 'g' + i, f, b })); }

export async function cardsHome() {
  const M = await meta(), cards = await allCards(), gl = await glossaryCards();
  const learned = [...cards, ...gl].filter(c => (state.cards[c.id]?.[0] || 0) >= 3).length;
  const review = [...cards, ...gl].filter(c => state.cards[c.id] && due(c.id)).length;
  view(`<h1>Flashcards</h1><p class="mut">${(cards.length + gl.length).toLocaleString()} cards. ${learned} well learned, ${review} due for review.</p>
  <div class="grid"><a class="card tile" href="#/deck/due"><div class="kicker">Spaced review</div><h3>Due today</h3><div class="small mut">${review} cards</div></a>
  <a class="card tile" href="#/deck/mix"><div class="kicker">Mixed</div><h3>Random 30</h3><div class="small mut">From every chapter</div></a>
  <a class="card tile" href="#/deck/glossary"><div class="kicker">Terms</div><h3>Glossary deck</h3><div class="small mut">${gl.length} cards</div></a></div>
  ${M.parts.map(p => `<h2>Part ${p.rom}. ${esc(p.title)}</h2><div class="card"><ul class="list">${p.chapters.map(c => `<li><a class="item" href="#/deck/c${c.num}"><span class="num">${c.num}</span><span>${esc(c.title)}<br><span class="small mut">${c.nc} cards</span></span></a></li>`).join('')}</ul></div>`).join('')}`);
}

export async function deck(key) {
  let cards, title;
  if (key === 'glossary') { cards = shuffle(await glossaryCards()); title = 'Glossary'; }
  else if (key === 'mix') { cards = shuffle(await allCards()).slice(0, 30); title = 'Random 30'; }
  else if (key === 'due') { cards = shuffle([...await allCards(), ...await glossaryCards()].filter(c => state.cards[c.id] && due(c.id))).slice(0, 60); title = 'Due today'; }
  else { const n = +key.slice(1); const c = await chapterData(n); cards = c.cards.slice().sort((a, b) => due(b.id) - due(a.id)); title = `Chapter ${n}`; }
  let i = 0, again = 0;
  const draw = () => {
    if (i >= cards.length) { view(`<h1>${esc(title)}</h1><div class="card"><div class="big">${cards.length ? 'Deck complete' : 'Nothing due'}</div><p class="mut">${cards.length ? `${cards.length} cards reviewed. ${again} will come back.` : 'Study a chapter deck and cards will return here when they are due.'}</p><a class="btn pri" href="#/cards">All decks</a></div>`); return; }
    const c = cards[i];
    const el = view(`<div class="row end"><a href="#/cards">All decks</a><b class="small">${esc(title)}: ${i + 1} of ${cards.length}</b></div>
    <div class="flash"><button aria-label="Flip card"><span class="face"><small>Tap to flip</small>${rich(c.f)}</span><span class="face back" aria-hidden="true"><small>Answer</small>${rich(c.b)}</span></button></div>
    <div class="row" style="justify-content:center"><button data-r="0">Again</button><button data-r="1" class="pri">Got it</button><button data-r="2">Easy</button></div>
    <p class="small mut" style="text-align:center">Swipe left for Again, right for Got it.</p>`);
    const b = $('.flash button', el);
    const rate = r => { schedule(c.id, r); if (r === 0) again++; i++; draw(); };
    let x0 = null, moved = false;
    b.onclick = () => { if (moved) { moved = false; return; } b.classList.toggle('flip'); const back = b.classList.contains('flip'); $('.face.back', b).setAttribute('aria-hidden', !back); $('.face', b).setAttribute('aria-hidden', back); };
    b.ontouchstart = e => { x0 = e.touches[0].clientX; moved = false; };
    b.ontouchmove = e => { const dx = e.touches[0].clientX - x0; if (Math.abs(dx) > 12) { moved = true; b.style.translate = dx + 'px 0'; } };
    b.ontouchend = e => { const dx = e.changedTouches[0].clientX - x0; b.style.translate = ''; if (dx > 90) rate(1); else if (dx < -90) rate(0); };
    $$('[data-r]', el).forEach(x => x.onclick = () => rate(+x.dataset.r));
  };
  draw();
}
