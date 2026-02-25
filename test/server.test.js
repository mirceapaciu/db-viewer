'use strict';

const request = require('supertest');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const app = require('../server');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
const TEST_DB = path.join(UPLOADS_DIR, 'test-fixture.db');

beforeAll(() => {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const db = new Database(TEST_DB);
  db.exec(`
    CREATE TABLE IF NOT EXISTS scores (
      player TEXT NOT NULL,
      points INTEGER NOT NULL
    );
    INSERT INTO scores (player, points) VALUES
      ('Alice', 120),
      ('Bob', 95),
      ('Carol', 140);
  `);
  db.close();
});

afterAll(() => {
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
});

describe('GET /api/databases', () => {
  it('returns a list of database filenames', async () => {
    const res = await request(app).get('/api/databases');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toContain('test-fixture.db');
  });
});

describe('GET /api/databases/:filename/tables', () => {
  it('returns the tables in a database', async () => {
    const res = await request(app).get('/api/databases/test-fixture.db/tables');
    expect(res.status).toBe(200);
    expect(res.body).toContain('scores');
  });

  it('returns 400 for a non-existent database', async () => {
    const res = await request(app).get('/api/databases/no-such.db/tables');
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});

describe('GET /api/databases/:filename/tables/:table/schema', () => {
  it('returns the column schema for a table', async () => {
    const res = await request(app).get('/api/databases/test-fixture.db/tables/scores/schema');
    expect(res.status).toBe(200);
    const colNames = res.body.map((c) => c.name);
    expect(colNames).toContain('player');
    expect(colNames).toContain('points');
  });
});

describe('GET /api/databases/:filename/tables/:table/data', () => {
  it('returns rows from the table', async () => {
    const res = await request(app).get('/api/databases/test-fixture.db/tables/scores/data');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(3);
    expect(res.body[0]).toHaveProperty('player');
    expect(res.body[0]).toHaveProperty('points');
  });

  it('respects the limit query parameter', async () => {
    const res = await request(app).get('/api/databases/test-fixture.db/tables/scores/data?limit=2');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
  });
});

describe('POST /api/upload', () => {
  it('rejects non-SQLite files', async () => {
    const res = await request(app)
      .post('/api/upload')
      .attach('database', Buffer.from('not a db'), { filename: 'bad.txt', contentType: 'text/plain' });
    expect(res.status).toBe(400);
  });

  it('uploads a valid SQLite file', async () => {
    const tmpDb = path.join(UPLOADS_DIR, 'upload-test-source.db');
    const db = new Database(tmpDb);
    db.exec('CREATE TABLE t (id INTEGER)');
    db.close();

    const res = await request(app)
      .post('/api/upload')
      .attach('database', tmpDb, { filename: 'upload-test-source.db' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('filename');
    expect(res.body).toHaveProperty('originalName', 'upload-test-source.db');

    // Cleanup
    const uploaded = path.join(UPLOADS_DIR, res.body.filename);
    if (fs.existsSync(uploaded)) fs.unlinkSync(uploaded);
    if (fs.existsSync(tmpDb)) fs.unlinkSync(tmpDb);
  });
});
