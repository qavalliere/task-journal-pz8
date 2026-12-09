const Task = require('../models/Task');
require('../models/Member');

async function createTask(data) {
  return Task.create(data);
}

async function getAllTasks() {
  return Task.find().sort({ createdAt: -1, _id: -1 })
    .populate('assignee', 'name');
}

async function getTaskById(id) {
  return Task.findById(id).populate('assignee', 'name');
}

async function getTasksByStatus(status) {
  return Task.find({ status }).sort({ createdAt: -1, _id: -1 })
    .populate('assignee', 'name');
}

async function updateTask(id, updateData) {
  return Task.findByIdAndUpdate(id, { $set: updateData }, {
    new: true, runValidators: true
  });
}

async function markAsCompleted(id) {
  return updateTask(id, { status: 'completed' });
}

async function deleteTask(id) {
  return Task.findByIdAndDelete(id);
}

async function getTasksSummary() {
  const rows = await Task.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);
  const summary = { pending: 0, completed: 0 };
  for (const row of rows) summary[row._id] = row.count;
  return summary;
}

module.exports = {
  createTask, getAllTasks, getTaskById, getTasksByStatus,
  updateTask, markAsCompleted, deleteTask, getTasksSummary
};
