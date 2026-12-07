import { isProjectList } from './state.js';

const KEY = 'project-hub:v1';

export function readStorage() {
  const raw = localStorage.getItem(KEY);
  if (raw === null) return null;

  const saved = JSON.parse(raw);

  if (!saved || !isProjectList(saved.projects) ||
      ![null, 'light', 'dark'].includes(saved.theme)) {
    throw new Error('Некорректное сохранение Project Hub');
  }

  return saved;
}

export function writeStorage(projects, theme) {
  localStorage.setItem(KEY, JSON.stringify({ projects, theme }));
}