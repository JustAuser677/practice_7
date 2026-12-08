import { state, getVisibleProjects, getStats } from './state.js';

export const systemTheme = matchMedia('(prefers-color-scheme: dark)');

const list = document.querySelector('#projects');
const template = document.querySelector('#project-template');
const message = document.querySelector('#message');
const warning = document.querySelector('#storage-warning');
const retry = document.querySelector('#retry');
const reset = document.querySelector('#reset');
const add = document.querySelector('#add');
const query = document.querySelector('#query');
const searchSubmit = document.querySelector('#search-submit');
const searchResult = document.querySelector('#search-result');
const filter = document.querySelector('#filter');
const sort = document.querySelector('#sort');
const theme = document.querySelector('#theme');

export function render() {
  const ready = state.phase === 'success';
  const dark = state.theme === null ? systemTheme.matches : state.theme === 'dark';

  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(dark));
  theme.disabled = add.disabled = query.disabled = filter.disabled = !ready;
  searchSubmit.disabled = !ready;
  sort.disabled = !ready;
  filter.value = state.filter;
  sort.value = state.sort;

  document.querySelector('#theme').textContent = dark ? 'Тёмная тема' : 'Светлая тема';
  for (const [id, count] of Object.entries(getStats())) {
    document.getElementById(id).textContent = ready ? count : '-';
  }

  const projects = ready ? getVisibleProjects() : [];
  const showSearchResult = ready && state.query !== null;
  searchResult.textContent = showSearchResult ? `Найдено проектов: ${projects.length}` : '';
  searchResult.classList.toggle('search-result--empty', showSearchResult && projects.length === 0);
  retry.hidden = state.phase !== 'error';
  reset.hidden = !ready || projects.length > 0;
  warning.textContent = state.warning;

  if (state.phase === 'loading') {
    message.textContent = 'Загрузка проектов…';
  } else if (state.phase === 'error') {
    message.textContent = 'Не удалось загрузить проекты.';
  } else {
    message.textContent = projects.length || showSearchResult ? '' : 'Нет проектов для показа.';
  }

  const cards = document.createDocumentFragment();

  for (const project of projects) {
    const card = template.content.firstElementChild.cloneNode(true);
    card.dataset.id = project.id;
    card.querySelector('.project-success').hidden = project.id !== state.createdProjectId;
    card.querySelector('h2').textContent = project.title;
    card.querySelector('.project-description').textContent = project.description;
    card.querySelector('[data-action="status"]').value = project.status;
    card.querySelector('progress').value = project.progress;
    card.querySelector('.percent').textContent = `${project.progress}%`;
    cards.append(card);
  }

  list.replaceChildren(cards);
}
