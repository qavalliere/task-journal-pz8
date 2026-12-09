const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: String,
  status: {
    type: String, enum: ['pending', 'completed'], default: 'pending'
  },
  priority: { type: Number, min: 1, max: 5 },
  dueDate: Date,
  assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'Member' }
}, { timestamps: true });

module.exports = mongoose.model('Task', taskSchema);
