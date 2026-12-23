// Entry point: navigation, routing, theme and offline support.
import { $, state, save, view, esc } from './core.js';
import { home, chapters, chapter, figures, cases, caseRun, planner, progress } from './study.js';
import { practiceHome, runner, stopTimer } from './quiz.js';
import { cardsHome, deck } from './cards.js';
import { toolsHome, tool, ref, search } from './tools.js';

const I = {
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>', practice: '<path d="M9 11l3 3 8-8M20 12v7H4V5h11"/>', cards: '<rect x="3" y="7" width="14" height="12" rx="2"/><path d="M7 4h12a2 2 0 0 1 2 2v10"/>',
  tools: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>', more: '<path d="M4 6h16M4 12h16M4 18h16"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  book: '<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2"/><path d="M20 5v13h-6"/>', case: '<path d="M3 12h4l3-7 4 14 3-7h4"/>', theme: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>',
};
const link = (h, label, icon, cls = '') => `<a href="${h}" class="${cls}"><svg viewBox="0 0 24 24" aria-hidden="true">${I[icon]}</svg>${label}</a>`;
$('#nav').innerHTML = '<div class="brand">Critical Care Nursing Companion</div>' + link('#/', 'Home', 'home') + link('#/practice', 'Practice', 'practice') + link('#/cards', 'Cards', 'cards') + link('#/tools', 'Tools', 'tools')
  + link('#/chapters', 'Chapters', 'book', 'side') + link('#/cases', 'Cases', 'case', 'side') + link('#/search', 'Search', 'search', 'side') + link('#/more', 'More', 'more');

const theme = t => { document.documentElement.dataset.theme = t; $('meta[name=theme-color]').content = t === 'dark' ? '#0c151a' : '#0b3b4f'; };
theme(state.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

function more() {
  const el = view(`<h1>More</h1><div class="card"><ul class="list">${[['#/chapters', 'Chapters and key points'], ['#/cases', 'Unfolding cases'], ['#/search', 'Search'], ['#/ref/drugs', 'Drug reference'], ['#/ref/scores', 'Scores and classifications'], ['#/ref/checklists', 'Bedside checklists'], ['#/ref/values', 'Formulas and reference values'], ['#/ref/glossary', 'Glossary'], ['#/figures', 'Figure library'], ['#/plan', 'Study planner'], ['#/progress', 'My progress and backup'], ['#/about', 'About and safety']].map(([h, t]) => `<li><a class="item" href="${h}">${t}</a></li>`).join('')}</ul></div><button id="th">Switch light or dark</button>`);
  $('#th', el).onclick = () => { state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; theme(state.theme); save(); };
}
function about() {
  view(`<h1>About and safety</h1><div class="card"><p>A free study companion to the book <i>Foundations of Critical Care Nursing</i>.</p><p>Questions, cards, cases and references were prepared with the help of AI and have not been independently reviewed by a clinical panel. Doses, targets and procedures differ between institutions and change over time. Check them against current sources.</p><p>This site is for education. It does not replace institutional protocols, prescriber orders, product labeling, guidelines or clinical judgment. All patient cases are invented. It is independent and is not affiliated with or endorsed by any board or certification body.</p><p>No account, no tracking. Your progress stays in this browser.</p></div>`);
}

const routes = { '': home, practice: practiceHome, exam: runner, cards: cardsHome, deck, tools: toolsHome, tool, ref, search, chapters, chapter: n => chapter(+n), cases, case: caseRun, figures, plan: planner, progress, more, about };
const tab = { exam: 'practice', deck: 'cards', tool: 'tools', chapter: 'chapters', case: 'cases', ref: 'more', figures: 'more', plan: 'more', progress: 'more', about: 'more' };
async function route() {
  stopTimer(); document.querySelectorAll('dialog').forEach(d => d.close());
  const [name = '', arg] = location.hash.replace(/^#\/?/, '').split('/');
  let cur = tab[name] || name; if (innerWidth < 900 && ['chapters', 'cases', 'search'].includes(cur)) cur = 'more';
  document.querySelectorAll('#nav a').forEach(a => a.toggleAttribute('aria-current', false));
  $(`#nav a[href="#/${cur}"]`)?.setAttribute('aria-current', 'page');
  try { await (routes[name] || home)(arg); }
  catch (e) { console.error(e); view(`<h1>Something did not load</h1><p>${esc(navigator.onLine ? 'Please reload the page.' : 'You appear to be offline. Connect once so the site can save itself.')}</p><button onclick="location.reload()">Reload</button>`); }
}
addEventListener('hashchange', route);
route();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
