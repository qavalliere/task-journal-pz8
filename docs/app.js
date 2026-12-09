const byId = id => document.getElementById(id);
const database = document.documentElement.dataset.mode === 'database';
const storageKey = 'task-journal-pz8-v1';
const initial = [
  { _id: 'sample2', title: 'Перевірити запити', priority: 3, status: 'completed' },
  { _id: 'sample1', title: 'Описати схему', priority: 2, status: 'pending' }
];
const statusName = { pending: 'Незавершена', completed: 'Завершена' };

function localTasks() {
  const saved = localStorage.getItem(storageKey);
  return saved ? JSON.parse(saved) : structuredClone(initial);
}
async function api(path, method = 'GET', data) {
  const response = await fetch('./api/' + path, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!response.ok) throw new Error('Запит не виконано (' + response.status + ')');
  return response.json();
}
function perform(action) {
  return async event => {
    try { byId('error').textContent = ''; await action(event); }
    catch (error) { byId('error').textContent = error.message; }
  };
}
async function save(method, id, data) {
  if (database) await api('tasks' + (id ? '/' + id : ''), method, data);
  else {
    let rows = localTasks();
    if (method === 'POST') rows.unshift({ _id: crypto.randomUUID(), status: 'pending', ...data });
    if (method === 'PATCH') rows = rows.map(t => t._id === id ? { ...t, ...data } : t);
    if (method === 'DELETE') rows = rows.filter(t => t._id !== id);
    localStorage.setItem(storageKey, JSON.stringify(rows));
  }
  await render();
}
function button(text, action) {
  const el = document.createElement('button');
  el.textContent = text;
  el.onclick = perform(action);
  return el;
}
async function render() {
  const filter = byId('filter').value;
  const all = database ? null : localTasks();
  const [rows, summary] = database
    ? await Promise.all([api('tasks' + (filter ? '?status=' + filter : '')), api('summary')])
    : [all.filter(t => !filter || t.status === filter), {
        pending: all.filter(t => t.status === 'pending').length,
        completed: all.filter(t => t.status === 'completed').length
      }];
  byId('summary').textContent = 'Незавершені: ' + summary.pending + ' · Завершені: ' + summary.completed;
  const list = byId('list');
  list.replaceChildren();
  for (const task of rows) {
    const li = document.createElement('li');
    const details = document.createElement('div');
    const title = document.createElement('span');
    title.textContent = task.title;
    const meta = document.createElement('small');
    meta.textContent = statusName[task.status] + ' · Пріоритет ' + (task.priority ?? '—');
    details.append(title, meta);
    const actions = document.createElement('div');
    const done = task.status === 'completed';
    actions.append(button(done ? 'Повернути' : 'Завершити', () =>
      save('PATCH', task._id, { status: done ? 'pending' : 'completed' })),
      button('Видалити', () => save('DELETE', task._id)));
    li.append(details, actions);
    list.append(li);
  }
  if (!rows.length) list.textContent = 'Справ за цим фільтром немає.';
}
byId('mode').textContent = database ? 'Джерело даних: MongoDB через сервер Node.js.'
  : 'Демонстрація GitHub Pages. Зміни зберігаються у цьому браузері.';
byId('filter').onchange = perform(render);
byId('form').onsubmit = perform(async event => {
  event.preventDefault();
  const title = byId('title').value.trim();
  if (!title) throw new Error('Введіть назву справи.');
  await save('POST', null, { title, priority: Number(byId('priority').value) });
  byId('form').reset();
});
perform(render)();
