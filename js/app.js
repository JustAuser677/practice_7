import {
  state, isProjectList, addProject, changeStatus, removeProject,
} from './state.js';
import { readStorage, writeStorage } from './storage.js';
import { render, systemTheme } from './render.js';

const list = document.querySelector('#projects');
const add = document.querySelector('#add');
const searchForm = document.querySelector('#search-form');
const query = document.querySelector('#query');
const dialog = document.querySelector('#dialog');
const form = document.querySelector('#form');
const formError = document.querySelector('#form-error');
const titleInput = form.elements.namedItem('title');
const descriptionInput = form.elements.namedItem('description');

async function loadProjects() {
  state.phase = 'loading';
  state.warning = '';
  render();

  let saved = null;

  try {
    saved = readStorage();
  } catch {
    state.warning = 'Не удалось прочитать сохранение.';
  }

  try {
    if (saved !== null) {
      state.projects = saved.projects;
      state.theme = saved.theme;
    } else {
      const response = await fetch('./data/projects.json');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const projects = await response.json();
      if (!isProjectList(projects)) throw new Error('Некорректный список проектов');

      state.projects = projects;
    }

    state.phase = 'success';
  } catch {
    state.phase = 'error';
  }

  render();
}

function saveAndRender() {
  try {
    writeStorage(state.projects, state.theme);
    state.warning = '';
  } catch {
    state.warning = 'Не удалось сохранить изменения. Они доступны до перезагрузки.';
  }

  render();
}

function clearFormError() {
  formError.textContent = '';
  titleInput.removeAttribute('aria-invalid');
  descriptionInput.removeAttribute('aria-invalid');
}

function showFormError(input, message) {
  formError.textContent = message;
  input.setAttribute('aria-invalid', 'true');
  input.focus();
}

function resetSearchAndFilter() {
  state.query = null;
  state.filter = 'all';
  searchForm.reset();
}

function submitProject(event) {
  event.preventDefault();
  clearFormError();

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();

  if (title.length < 3 || title.length > 80) {
    showFormError(titleInput, 'Название должно содержать от 3 до 80 символов.');
    return;
  }

  if (description.length < 5 || description.length > 240) {
    showFormError(descriptionInput, 'Описание должно содержать от 5 до 240 символов.');
    return;
  }

  state.createdProjectId = addProject(title, description);
  resetSearchAndFilter();
  form.reset();
  dialog.close();
  saveAndRender();
}

function focusCard(id, index, action) {
  const cards = [...list.children];
  const card = cards.find((item) => item.dataset.id === id) ??
    cards[index] ?? cards[index - 1];

  (card?.querySelector(`[data-action="${action}"]`) ?? add).focus();
}

function bindEvents() {
  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    state.query = query.value;
    render();
  });

  document.querySelector('#filter').addEventListener('change', (event) => {
    state.filter = event.target.value;
    render();
  });

  document.querySelector('#sort').addEventListener('change', (event) => {
    state.sort = event.target.value;
    render();
  });

  document.querySelector('#reset').addEventListener('click', () => {
    resetSearchAndFilter();
    render();
    query.focus();
  });

  const retry = document.querySelector('#retry');

  retry.addEventListener('click', async () => {
    await loadProjects();
    (state.phase === 'success' ? query : retry).focus();
  });

  add.addEventListener('click', () => {
    form.reset();
    clearFormError();
    dialog.showModal();
  });

  document.querySelector('#cancel').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => add.focus());
  form.addEventListener('submit', submitProject);

  list.addEventListener('change', (event) => {
    if (!event.target.matches('[data-action="status"]')) return;

    const card = event.target.closest('.project');
    const index = [...list.children].indexOf(card);

    changeStatus(card.dataset.id, event.target.value);
    saveAndRender();
    focusCard(card.dataset.id, index, 'status');
  });

  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action="delete"]');
    if (!button) return;

    const card = button.closest('.project');
    const project = state.projects.find(({ id }) => id === card.dataset.id);

    if (!window.confirm(`Удалить проект «${project.title}»?`)) return;

    const index = [...list.children].indexOf(card);
    removeProject(project.id);
    saveAndRender();
    focusCard(project.id, index, 'delete');
  });

  document.querySelector('#theme').addEventListener('click', () => {
    state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    saveAndRender();
  });

  systemTheme.addEventListener('change', () => {
    if (state.theme === null) render();
  });
}

bindEvents();
loadProjects();
