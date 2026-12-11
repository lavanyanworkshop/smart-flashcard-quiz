const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const db = require('./db');

function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
}

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Root API overview
app.get('/', (req, res) => {
  res.json({
    name: 'Acadify AI Backend API',
    status: 'ok',
    endpoints: [
      'GET /api/health',
      'GET /api/items',
      'POST /api/items',
      'DELETE /api/items/:id',
      'POST /api/auth/register',
      'POST /api/auth/login'
    ]
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Fetch all records ordered by newest first
app.get('/api/items', (req, res) => {
  try {
    const rows = db
      .prepare('SELECT * FROM items ORDER BY created_at DESC, id DESC')
      .all();

    const items = rows.map((row) => ({
      id: row.id,
      title: row.title,
      topic: row.topic,
      cards: JSON.parse(row.cards_json || '[]'),
      created_at: row.created_at
    }));

    res.json(items);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch items' });
  }
});

// Insert a new record into SQLite
app.post('/api/items', (req, res) => {
  const { title, topic = 'General', cards = [] } = req.body || {};

  if (!title || typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'title is required and must be a non-empty string' });
  }

  if (!Array.isArray(cards)) {
    return res.status(400).json({ error: 'cards must be an array' });
  }

  try {
    const info = db
      .prepare('INSERT INTO items (title, topic, cards_json) VALUES (?, ?, ?)')
      .run(title.trim(), String(topic || 'General').trim(), JSON.stringify(cards));

    const created = db
      .prepare('SELECT * FROM items WHERE id = ?')
      .get(info.lastInsertRowid);

    res.status(201).json({
      id: created.id,
      title: created.title,
      topic: created.topic,
      cards: JSON.parse(created.cards_json || '[]'),
      created_at: created.created_at
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create item' });
  }
});

// Delete a record by ID
app.delete('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid item id' });
  }

  try {
    const info = db.prepare('DELETE FROM items WHERE id = ?').run(id);
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Item not found' });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete item' });
  }
});

// Register a new user profile
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Display name is required' });
  }
  if (!email || !String(email).trim()) {
    return res.status(400).json({ error: 'Email is required' });
  }
  if (!password || String(password).length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  try {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const info = db
      .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
      .run(String(name).trim(), normalizedEmail, hashPassword(password));

    res.status(201).json({
      id: info.lastInsertRowid,
      name: String(name).trim(),
      email: normalizedEmail
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create profile' });
  }
});

// Log in to an existing user profile
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  try {
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail);
    if (!user || user.password_hash !== hashPassword(password)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json({
      id: user.id,
      name: user.name,
      email: user.email
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to log in' });
  }
});

app.listen(PORT, () => {
  console.log(`Acadify backend listening on http://localhost:${PORT}`);
});
