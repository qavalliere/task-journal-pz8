const mongoose = require('mongoose');
const assert = require('node:assert/strict');
const { connect } = require('./db');
const Member = require('./models/Member');
const tasks = require('./controllers/TaskController');

async function run() {
  const dbName = 'pz8_demo_' + new mongoose.Types.ObjectId();
  await connect(dbName);
  console.log('База демонстрації:', dbName);
  const member = await Member.create({ name: 'Олена' });
  const first = await tasks.createTask({
    title: '  Описати схему  ', priority: 2, assignee: member._id
  });
  const second = await tasks.createTask({
    title: 'Перевірити запити', description: 'Перевірка вибірки за статусом',
    dueDate: new Date('2026-12-18'), priority: 3, assignee: member._id
  });
  assert.equal(first.title, 'Описати схему');
  assert.equal(first.status, 'pending');
  console.log('createTask →', first.title, '|', first.status, '| id:', first.id);
  console.log('createTask →', second.title, '|', second.status, '| id:', second.id);
  const list = await tasks.getAllTasks();
  assert.deepEqual(list.map(t => t.id), [second.id, first.id]);
  console.log('getAllTasks →', list.map(t => t.title).join(' → '));
  const found = await tasks.getTaskById(first._id);
  assert.equal(found.assignee.name, 'Олена');
  console.log('getTaskById + populate →', found.title, '| виконавець:', found.assignee.name);
  const changed = await tasks.updateTask(first._id, { priority: 5 });
  assert.equal(changed.priority, 5);
  console.log('updateTask →', changed.title, '| priority:', changed.priority);
  const done = await tasks.markAsCompleted(second._id);
  assert.equal(done.status, 'completed');
  console.log('markAsCompleted →', done.title, '|', done.status);
  const filtered = await tasks.getTasksByStatus('completed');
  assert.deepEqual(filtered.map(t => t.id), [second.id]);
  console.log('getTasksByStatus(completed) →', filtered.map(t => t.title).join(', '));
  const before = await tasks.getTasksSummary();
  assert.deepEqual(before, { pending: 1, completed: 1 });
  console.log('getTasksSummary →', JSON.stringify(before));
  const removed = await tasks.deleteTask(first._id);
  assert.equal(removed.id, first.id);
  assert.equal(await tasks.getTaskById(first._id), null);
  console.log('deleteTask →', removed.title, '| повторний пошук: null');
  const after = await tasks.getTasksSummary();
  assert.deepEqual(after, { pending: 0, completed: 1 });
  console.log('getTasksSummary →', JSON.stringify(after));
  await assert.rejects(tasks.updateTask(second._id, { priority: 6 }), { name: 'ValidationError' });
  console.log('updateTask(priority: 6) → ValidationError');
  console.log('Усі перевірки пройдено.');
}

run().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
