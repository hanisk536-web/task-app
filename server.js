const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const db = new Database(path.join(__dirname, 'data.db'));

// Schema: the database itself enforces basic rules as a second line of defence.
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT    NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
    done       INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)),
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
  );
`);

const toTask = (row) => row && { ...row, done: row.done === 1 };

// Validation: runs before anything is written.
function cleanTitle(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length >= 1 && trimmed.length <= 200 ? trimmed : null;
}

app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/tasks', (req, res) => {
  const rows = db.prepare('SELECT * FROM tasks ORDER BY id DESC').all();
  res.json(rows.map(toTask));
});

app.post('/api/tasks', (req, res) => {
  const title = cleanTitle(req.body?.title);
  if (!title) return res.status(400).json({ error: 'title must be 1 to 200 characters' });

  const info = db.prepare('INSERT INTO tasks (title) VALUES (?)').run(title);
  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(toTask(row));
});

app.patch('/api/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'invalid id' });

  const sets = [];
  const values = [];

  if (req.body.title !== undefined) {
    const title = cleanTitle(req.body.title);
    if (!title) return res.status(400).json({ error: 'title must be 1 to 200 characters' });
    sets.push('title = ?');
    values.push(title);
  }
  if (req.body.done !== undefined) {
    if (typeof req.body.done !== 'boolean') return res.status(400).json({ error: 'done must be true or false' });
    sets.push('done = ?');
    values.push(req.body.done ? 1 : 0);
  }
  if (sets.length === 0) return res.status(400).json({ error: 'nothing to update' });

  const info = db.prepare(`UPDATE tasks SET ${sets.join(', ')} WHERE id = ?`).run(...values, id);
  if (info.changes === 0) return res.status(404).json({ error: 'task not found' });

  res.json(toTask(db.prepare('SELECT * FROM tasks WHERE id = ?').get(id)));
});

app.delete('/api/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'invalid id' });

  const info = db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'task not found' });
  res.status(204).end();
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Running on http://localhost:${PORT}`));