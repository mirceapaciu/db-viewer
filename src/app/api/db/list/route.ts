import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';

export async function GET() {
  const dataDir = path.resolve(process.cwd(), 'data');
  try {
    const files = fs.readdirSync(dataDir).filter(file => file.endsWith('.sqlite') || file.endsWith('.db'));
    return NextResponse.json({ files });
  } catch (error) {
    console.error('Failed to list DB files:', error);
    return NextResponse.json({ error: 'Failed to list DB files' }, { status: 500 });
  }
}