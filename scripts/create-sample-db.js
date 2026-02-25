'use strict';

/**
 * Creates a sample SQLite database in uploads/sample.db with two tables:
 *   - monthly_sales: monthly revenue and unit figures
 *   - products: product catalogue with prices and stock levels
 *
 * Run with: node scripts/create-sample-db.js
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const dbPath = path.join(UPLOADS_DIR, 'sample.db');
const db = new Database(dbPath);

db.exec(`
  DROP TABLE IF EXISTS monthly_sales;
  CREATE TABLE monthly_sales (
    month   TEXT    NOT NULL,
    revenue REAL    NOT NULL,
    units   INTEGER NOT NULL
  );
  INSERT INTO monthly_sales (month, revenue, units) VALUES
    ('Jan', 42500, 850),
    ('Feb', 38200, 764),
    ('Mar', 51000, 1020),
    ('Apr', 47800, 956),
    ('May', 55300, 1106),
    ('Jun', 61200, 1224),
    ('Jul', 58700, 1174),
    ('Aug', 63400, 1268),
    ('Sep', 57100, 1142),
    ('Oct', 49800, 996),
    ('Nov', 71500, 1430),
    ('Dec', 89200, 1784);

  DROP TABLE IF EXISTS products;
  CREATE TABLE products (
    name     TEXT NOT NULL,
    category TEXT NOT NULL,
    price    REAL NOT NULL,
    stock    INTEGER NOT NULL
  );
  INSERT INTO products (name, category, price, stock) VALUES
    ('Widget A',     'Widgets', 9.99,  500),
    ('Widget B',     'Widgets', 14.99, 320),
    ('Gadget X',     'Gadgets', 49.99, 120),
    ('Gadget Y',     'Gadgets', 79.99,  85),
    ('Doohickey',    'Misc',     5.49, 1200),
    ('Thingamajig',  'Misc',    24.99,  200);
`);

db.close();
console.log(`Sample database created at ${dbPath}`);
