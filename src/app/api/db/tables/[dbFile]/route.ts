import { NextResponse } from 'next/server';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';

export const runtime = 'nodejs';

export async function GET(request: Request, { params }: { params: Promise<{ dbFile: string }> }) {
  const { dbFile } = await params;
  const dataDir = path.resolve(process.cwd(), 'data');
  const dbPath = path.join(dataDir, dbFile);

  try {
    const db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    });

    const tables = await db.all(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';"
    );

    await db.close();

    return NextResponse.json({ tables: tables.map(t => t.name) });
  } catch (error) {
    console.error('Failed to list tables:', error);
    return NextResponse.json({ error: 'Failed to list tables' }, { status: 500 });
  }
}