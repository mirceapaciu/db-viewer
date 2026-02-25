import { NextResponse } from 'next/server';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';

export const runtime = 'nodejs';

export async function GET(request: Request, { params }: { params: Promise<{ dbFile: string, table: string }> }) {
  const { dbFile, table } = await params;
  const dataDir = path.resolve(process.cwd(), 'data');
  const dbPath = path.join(dataDir, dbFile);

  try {
    const db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    });

    const safeTableName = table.replace(/"/g, '""');
    const data = await db.all(`SELECT * FROM "${safeTableName}"`);

    const columns = data.length > 0 ? Object.keys(data[0]) : [];

    await db.close();

    return NextResponse.json({ data, columns });
  } catch (error) {
    console.error('Failed to fetch data:', error);
    return NextResponse.json({ error: 'Failed to fetch data' }, { status: 500 });
  }
}