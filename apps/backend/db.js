import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database path
const dbPath = path.join(__dirname, 'lottery.db');
const db = new DatabaseSync(dbPath);

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS drawings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    region TEXT NOT NULL,
    province TEXT NOT NULL,
    date TEXT NOT NULL,
    UNIQUE(region, province, date)
  );

  CREATE TABLE IF NOT EXISTS prize_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    drawing_id INTEGER NOT NULL,
    prize_name TEXT NOT NULL,
    value TEXT NOT NULL,
    FOREIGN KEY (drawing_id) REFERENCES drawings(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_drawings_date ON drawings(date);
  CREATE INDEX IF NOT EXISTS idx_drawings_region ON drawings(region);
  CREATE INDEX IF NOT EXISTS idx_prize_results_drawing ON prize_results(drawing_id);
`);

console.log('Database initialized successfully at:', dbPath);

// Helper queries
export const getDatabase = () => db;

export function insertDrawing({ region, province, date }) {
  const checkStmt = db.prepare('SELECT id FROM drawings WHERE region = ? AND province = ? AND date = ?');
  const existing = checkStmt.all(region, province, date);
  if (existing.length > 0) {
    return existing[0].id;
  }

  const insertStmt = db.prepare('INSERT INTO drawings (region, province, date) VALUES (?, ?, ?)');
  const info = insertStmt.run(region, province, date);
  return info.lastInsertRowid;
}

export function insertPrizeResult({ drawingId, prizeName, value }) {
  const insertStmt = db.prepare('INSERT INTO prize_results (drawing_id, prize_name, value) VALUES (?, ?, ?)');
  insertStmt.run(drawingId, prizeName, value);
}

export function clearDrawingResults(drawingId) {
  const deleteStmt = db.prepare('DELETE FROM prize_results WHERE drawing_id = ?');
  deleteStmt.run(drawingId);
}

export function deleteDrawing(drawingId) {
  const deleteStmt = db.prepare('DELETE FROM drawings WHERE id = ?');
  deleteStmt.run(drawingId);
}
