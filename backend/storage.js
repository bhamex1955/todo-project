import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'todos.json');
const HISTORY_FILE = path.join(DATA_DIR, 'todos.history.json');

async function ensureJsonArrayFile(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    if (raw.trim() === '') {
      await fs.writeFile(filePath, JSON.stringify([], null, 2), 'utf-8');
      return;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error(`Invalid format in ${path.basename(filePath)}: expected an array`);
    }
  } catch (err) {
    if (err.code === 'ENOENT') {
      await fs.writeFile(filePath, JSON.stringify([], null, 2), 'utf-8');
    } else {
      throw new Error(
        `${path.basename(filePath)} is corrupted and will not be overwritten: ${err.message}`
      );
    }
  }
}

export async function initDb() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await ensureJsonArrayFile(DB_FILE);
  await ensureJsonArrayFile(HISTORY_FILE);
}

export async function readTodos() {
  const raw = await fs.readFile(DB_FILE, 'utf-8');
  if (raw.trim() === '') return [];
  return JSON.parse(raw);
}

export async function writeTodos(todos) {
  await fs.writeFile(DB_FILE, JSON.stringify(todos, null, 2), 'utf-8');
}

export async function readHistory() {
  const raw = await fs.readFile(HISTORY_FILE, 'utf-8');
  if (raw.trim() === '') return [];
  return JSON.parse(raw);
}

export async function writeHistory(history) {
  await fs.writeFile(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf-8');
}

export async function appendHistory(action, todoSnapshot) {
  const history = await readHistory();
  const entry = {
    historyId: crypto.randomUUID(),
    action, // 'CREATED' | 'UPDATED' | 'DELETED' | 'CLEARED_COMPLETED' | 'RESTORED'
    timestamp: new Date().toISOString(),
    todo: { ...todoSnapshot }
  };
  history.push(entry);
  await writeHistory(history);
  return entry;
}
