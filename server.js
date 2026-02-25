'use strict';

const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 3000;

const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${file.originalname}`;
    cb(null, unique);
  },
});
const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    if (file.originalname.endsWith('.db') || file.originalname.endsWith('.sqlite') || file.originalname.endsWith('.sqlite3')) {
      cb(null, true);
    } else {
      cb(new Error('Only .db, .sqlite, and .sqlite3 files are allowed'));
    }
  },
});

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function openDb(dbPath) {
  if (!fs.existsSync(dbPath)) {
    throw new Error('Database file not found');
  }
  return new Database(dbPath, { readonly: true });
}

// Upload a SQLite database file
app.post('/api/upload', upload.single('database'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  res.json({ filename: req.file.filename, originalName: req.file.originalname });
});

// List uploaded databases
app.get('/api/databases', (_req, res) => {
  const files = fs.readdirSync(UPLOADS_DIR).filter(
    (f) => f.endsWith('.db') || f.endsWith('.sqlite') || f.endsWith('.sqlite3')
  );
  res.json(files);
});

// List tables in a database
app.get('/api/databases/:filename/tables', (req, res) => {
  const dbPath = path.join(UPLOADS_DIR, req.params.filename);
  try {
    const db = openDb(dbPath);
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
    db.close();
    res.json(tables.map((t) => t.name));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get schema for a table
app.get('/api/databases/:filename/tables/:table/schema', (req, res) => {
  const dbPath = path.join(UPLOADS_DIR, req.params.filename);
  try {
    const db = openDb(dbPath);
    const columns = db.prepare(`PRAGMA table_info(${JSON.stringify(req.params.table)})`).all();
    db.close();
    res.json(columns);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get data from a table (with optional limit)
app.get('/api/databases/:filename/tables/:table/data', (req, res) => {
  const dbPath = path.join(UPLOADS_DIR, req.params.filename);
  const limit = Math.min(parseInt(req.query.limit, 10) || 500, 5000);
  try {
    const db = openDb(dbPath);
    const rows = db.prepare(`SELECT * FROM ${JSON.stringify(req.params.table)} LIMIT ?`).all(limit);
    db.close();
    res.json(rows);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Error handler
app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`DB Viewer running at http://localhost:${PORT}`);
  });
}

module.exports = app;
