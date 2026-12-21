// The app's pages, by address: #/ (the recipes, with search and tags), #/r/<id> (a recipe),
// #/about and #/settings.
import { RECIPES, allTags, minutes, recipeById, search, type Recipe } from './recipes';
import { RecipePage } from './recipePage';
import { underWay } from './store';
import { mountAbout } from './about';
import { BACK_ICON, GEAR_ICON, INFO_ICON, SHARE_ICON } from './icons';
import { esc } from './html';
import { APP, openShareSheet, shareLinks } from './share';
import { getAppearance, setAppearance, type Appearance } from './theme';

/** The search and tags chosen: kept while the app is open, so coming back from a recipe keeps them. */
let query = '';
let chosen: string[] = [];
/** Whether all the tags are showing, not just the most used. */
let allShown = false;
const FEW_TAGS = 10;

/** The list's top bar: its title, then Share, Settings and About. */
function listTop(): string {
  const links = shareLinks();
  return `<header class="topbar">
  <h1>${APP}</h1>
  <button type="button" class="top-action top-icon" data-share aria-label="Share" aria-expanded="false">${SHARE_ICON}</button>
  <a class="top-action top-icon" href="#/settings" aria-label="Settings">${GEAR_ICON}</a>
  <a class="top-action top-icon" href="#/about" aria-label="About">${INFO_ICON}</a>
</header>
<div class="share-menu" data-share-menu hidden>
  <a class="btn" href="${links.text}">Send a text</a>
  <a class="btn secondary" href="${links.email}">Send an email</a>
</div>`;
}

/** A page under the list (About, Settings): back arrow, centered title. */
const subHeader = (title: string) =>
  `<header class="topbar sub"><a class="back-icon top-icon" href="#/" aria-label="Back to recipes">${BACK_ICON}</a><h1>${title}</h1></header>`;

const time = (r: Recipe) => (r.time?.total ? minutes(r.time.total) : '');

const card = (r: Recipe) =>
  `<li><a class="card recipe-card" href="#/r/${r.id}"><span class="card-title">${esc(r.title)}</span><span class="card-summary">${esc(r.summary)}</span><span class="card-meta">${[time(r), r.source.site]
    .filter(Boolean)
    .map(esc)
    .join(' · ')}</span></a></li>`;

function listHtml(): string {
  const cooking = underWay()
    .map(recipeById)
    .filter((r): r is Recipe => !!r);
  return `${listTop()}
<main class="page">
  ${cooking.length ? `<section class="cooking"><h2>Cooking now</h2><ul class="cards">${cooking.map(card).join('')}</ul></section>` : ''}
  <label class="search"><span class="sr-only">Search recipes</span><input type="search" data-search placeholder="Search: soup, venison, zucchini…" value="${esc(query)}" autocomplete="off" enterkeyhint="search"></label>
  <div class="chips" role="group" aria-label="Tags" data-tags></div>
  <p class="count" data-count aria-live="polite"></p>
  <ul class="cards" data-results></ul>
</main>`;
}

function showResults(root: HTMLElement): void {
  const found = search(query, chosen);
  const tags = allTags(RECIPES);
  const shown = allShown ? tags : [...new Set([...tags.slice(0, FEW_TAGS), ...chosen])];
  root.querySelector('[data-tags]')!.innerHTML =
    shown.map((t) => `<button type="button" class="chip" data-tag="${esc(t)}" aria-pressed="${chosen.includes(t)}">${esc(t)}</button>`).join('') +
    (tags.length > FEW_TAGS ? `<button type="button" class="chip more" data-more>${allShown ? 'Fewer tags' : 'More tags'}</button>` : '');
  root.querySelector('[data-count]')!.textContent =
    found.length === RECIPES.length ? `${RECIPES.length} recipes` : found.length ? `${found.length} of ${RECIPES.length} recipes` : 'No recipes match. Try fewer words or tags.';
  root.querySelector('[data-results]')!.innerHTML = found.map(card).join('');
}

function showList(root: HTMLElement): void {
  root.innerHTML = listHtml();
  showResults(root);
  setUpShare(root);
  const input = root.querySelector<HTMLInputElement>('[data-search]')!;
  input.addEventListener('input', () => {
    query = input.value;
    showResults(root);
  });
  root.querySelector('[data-tags]')!.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.more !== undefined) allShown = !allShown;
    else chosen = chosen.includes(b.dataset.tag!) ? chosen.filter((t) => t !== b.dataset.tag) : [...chosen, b.dataset.tag!];
    showResults(root);
    root.querySelector<HTMLElement>(b.dataset.more !== undefined ? '[data-more]' : `[data-tag="${CSS.escape(b.dataset.tag!)}"]`)?.focus();
  });
}

/** Share: the phone's share sheet, or text and email links where there isn't one. */
function setUpShare(root: HTMLElement): void {
  const button = root.querySelector<HTMLButtonElement>('[data-share]')!;
  const menu = root.querySelector<HTMLElement>('[data-share-menu]')!;
  button.addEventListener('click', async () => {
    if (await openShareSheet()) return;
    menu.hidden = !menu.hidden;
    button.setAttribute('aria-expanded', String(!menu.hidden));
  });
}

function showAbout(root: HTMLElement): void {
  root.innerHTML = `${subHeader('About')}<main class="page prose about"></main>`;
  mountAbout(root.querySelector<HTMLElement>('.about')!);
}

function showSettings(root: HTMLElement): void {
  const choices: [Appearance, string][] = [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']];
  const now = getAppearance();
  root.innerHTML = `${subHeader('Settings')}
<main class="page">
  <section class="setting">
    <h2>Appearance</h2>
    <div class="segmented" role="group" aria-label="Appearance">${choices
      .map(([id, label]) => `<button type="button" data-appearance="${id}" aria-pressed="${id === now}">${label}</button>`)
      .join('')}</div>
    <p class="setting-note">Automatic follows your phone’s light or dark mode.</p>
  </section>
</main>`;
  const buttons = root.querySelectorAll<HTMLButtonElement>('[data-appearance]');
  buttons.forEach((btn) =>
    btn.addEventListener('click', () => {
      setAppearance(btn.dataset.appearance as Appearance);
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    }),
  );
}

/** Shows the page for the current address, and follows changes to it. */
export function startApp(root: HTMLElement): () => void {
  let page: { destroy(): void } | null = null;
  const show = () => {
    page?.destroy();
    page = null;
    const hash = location.hash;
    const recipe = recipeById(/^#\/r\/([\w-]+)$/.exec(hash)?.[1] ?? '');
    if (recipe) {
      document.title = `${recipe.title} - ${APP}`;
      page = new RecipePage(root, recipe);
    } else if (hash === '#/about') {
      document.title = `About - ${APP}`;
      showAbout(root);
    } else if (hash === '#/settings') {
      document.title = `Settings - ${APP}`;
      showSettings(root);
    } else {
      document.title = APP;
      showList(root);
    }
    document.documentElement.scrollTop = 0;
  };
  window.addEventListener('hashchange', show);
  show();
  return () => {
    window.removeEventListener('hashchange', show);
    page?.destroy();
  };
}
