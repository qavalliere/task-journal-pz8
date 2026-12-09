const mongoose = require('mongoose');

async function connect(dbName) {
  if (!process.env.DB_URI) throw new Error('Задайте DB_URI у файлі .env');
  const options = dbName ? { dbName } : {};
  await mongoose.connect(process.env.DB_URI, options);
}

module.exports = { connect };
