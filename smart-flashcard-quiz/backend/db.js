const path = require('path');
const Database = require('better-sqlite3');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL');

// Create initial table(s) on startup
db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    topic TEXT DEFAULT 'General',
    cards_json TEXT NOT NULL DEFAULT '[]',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed 2 sample rows if the table is empty
const { count } = db.prepare('SELECT COUNT(*) AS count FROM items').get();
if (count === 0) {
  const insert = db.prepare(
    'INSERT INTO items (title, topic, cards_json) VALUES (?, ?, ?)'
  );

  insert.run(
    'Cell Biology Basics',
    'Biology',
    JSON.stringify([
      {
        question: 'What is the powerhouse of the cell?',
        answer: 'Mitochondria — produces ATP through cellular respiration.'
      },
      {
        question: 'What organelle controls what enters and leaves the cell?',
        answer: 'The cell membrane (plasma membrane), a selectively permeable lipid bilayer.'
      }
    ])
  );

  insert.run(
    'JavaScript Fundamentals',
    'Coding',
    JSON.stringify([
      {
        question: 'What is the difference between let and const?',
        answer: 'let allows reassignment; const creates a block-scoped binding that cannot be reassigned.'
      },
      {
        question: 'What does Array.prototype.map() return?',
        answer: 'A new array populated with the results of calling a provided function on every element.'
      }
    ])
  );
}

module.exports = db;
