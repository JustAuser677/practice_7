const defaultProgress = { new: 0, in_progress: 50, done: 100 };

export const state = {
  projects: [],
  createdProjectId: null,
  query: null,
  filter: 'all',
  sort: 'original',
  theme: null,
  phase: 'loading',
  warning: '',
};

function isWorkProgress(progress) {
  return Number.isInteger(progress) && progress >= 1 && progress <= 99;
}

export function isProjectList(value) {
  if (!Array.isArray(value)) return false;

  const ids = new Set();

  return value.every((project) => {
    if (!project || typeof project !== 'object') return false;

    const { id, title, description, status, progress } = project;

    if (
      typeof id !== 'string' || !id.trim() || ids.has(id) ||
      typeof title !== 'string' || !title.trim() ||
      typeof description !== 'string' || !description.trim() ||
      typeof status !== 'string' || !Object.hasOwn(defaultProgress, status)
    ) return false;

    ids.add(id);

    return status === 'in_progress'
      ? isWorkProgress(progress)
      : progress === defaultProgress[status];
  });
}

export function getVisibleProjects() {
  const query = (state.query ?? '').trim().toLowerCase();

  const projects = state.projects.filter(({ title, description, status }) => {
    const matchesSearch = title.toLowerCase().includes(query) ||
      description.toLowerCase().includes(query);

    return matchesSearch && (state.filter === 'all' || status === state.filter);
  });

  if (state.sort === 'title') {
    projects.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  } else if (state.sort === 'progress') {
    projects.sort((a, b) => b.progress - a.progress);
  }

  return projects;
}

export function getStats() {
  return {
    total: state.projects.length,
    working: state.projects.filter(({ status }) => status === 'in_progress').length,
    done: state.projects.filter(({ status }) => status === 'done').length,
  };
}

export function addProject(title, description) {
  const project = {
    id: crypto.randomUUID(),
    title,
    description,
    status: 'new',
    progress: 0,
  };

  state.projects.push(project);
  return project.id;
}

export function changeStatus(id, status) {
  const project = state.projects.find((item) => item.id === id);
  if (!project || !Object.hasOwn(defaultProgress, status)) return;

  project.status = status;

  if (status !== 'in_progress' || !isWorkProgress(project.progress)) {
    project.progress = defaultProgress[status];
  }
}

export function removeProject(id) {
  state.projects = state.projects.filter((project) => project.id !== id);
  if (state.createdProjectId === id) state.createdProjectId = null;
}
