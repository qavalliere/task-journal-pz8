const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { connect } = require('./db');
const tasks = require('./controllers/TaskController');

const assets = {
  '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'],
  '/style.css': ['style.css', 'text/css'], '/run.txt': ['run.txt', 'text/plain']
};

async function input(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 16000) throw new Error('Завеликий запит');
  }
  const data = JSON.parse(text);
  const fields = ['title', 'description', 'priority', 'dueDate', 'status', 'assignee'];
  return Object.fromEntries(Object.entries(data).filter(([key]) => fields.includes(key)));
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const asset = assets[url.pathname];
  if (req.method === 'GET' && asset) {
    let body = await fs.readFile(path.join(__dirname, 'docs', asset[0]), 'utf8');
    if (asset[0] === 'index.html') body = body.replace('data-mode="browser"', 'data-mode="database"');
    res.writeHead(200, { 'Content-Type': asset[1] + '; charset=utf-8' });
    return res.end(body);
  }
  const send = (code, value) => {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(value));
  };
  const route = url.pathname;
  if (req.method === 'GET' && route === '/api/summary') return send(200, await tasks.getTasksSummary());
  if (route === '/api/tasks') {
    if (req.method === 'POST') return send(201, await tasks.createTask(await input(req)));
    if (req.method === 'GET') {
      const status = url.searchParams.get('status');
      return send(200, status ? await tasks.getTasksByStatus(status) : await tasks.getAllTasks());
    }
  }
  const match = route.match(/^\/api\/tasks\/([0-9a-f]{24})$/i);
  if (match) {
    let task;
    if (req.method === 'GET') task = await tasks.getTaskById(match[1]);
    else if (req.method === 'PATCH') task = await tasks.updateTask(match[1], await input(req));
    else if (req.method === 'DELETE') task = await tasks.deleteTask(match[1]);
    else return send(405, { error: 'Метод не підтримується' });
    return task ? send(200, task) : send(404, { error: 'Справу не знайдено' });
  }
  send(404, { error: 'Маршрут не знайдено' });
}

connect().then(() => {
  const port = Number(process.env.PORT || 3000);
  http.createServer((req, res) => handle(req, res).catch(error => {
    const invalid = ['SyntaxError', 'CastError', 'ValidationError'].includes(error.name);
    res.writeHead(invalid ? 400 : 500, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: invalid ? 'Перевірте дані справи' : 'Помилка сервера' }));
  })).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
}).catch(error => { console.error(error.message); process.exitCode = 1; });
