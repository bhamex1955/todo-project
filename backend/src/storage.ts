import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import type { Todo, HistoryAction, HistoryEntry } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'todos.json');
const HISTORY_FILE = path.join(DATA_DIR, 'todos.history.json');

async function ensureJsonArrayFile(filePath: string): Promise<void> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    if (raw.trim() === '') {
      await fs.writeFile(filePath, JSON.stringify([], null, 2), 'utf-8');
      return;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error(`Invalid format in ${path.basename(filePath)}: expected an array`);
    }
  } catch (err: unknown) {
    const nodeErr = err as NodeJS.ErrnoException;
    if (nodeErr.code === 'ENOENT') {
      await fs.writeFile(filePath, JSON.stringify([], null, 2), 'utf-8');
    } else {
      throw new Error(
        `${path.basename(filePath)} is corrupted and will not be overwritten: ${nodeErr.message}`
      );
    }
  }
}

export async function initDb(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await ensureJsonArrayFile(DB_FILE);
  await ensureJsonArrayFile(HISTORY_FILE);
}

export async function readTodos(): Promise<Todo[]> {
  const raw = await fs.readFile(DB_FILE, 'utf-8');
  if (raw.trim() === '') return [];
  return JSON.parse(raw) as Todo[];
}

export async function writeTodos(todos: Todo[]): Promise<void> {
  await fs.writeFile(DB_FILE, JSON.stringify(todos, null, 2), 'utf-8');
}

export async function readHistory(): Promise<HistoryEntry[]> {
  const raw = await fs.readFile(HISTORY_FILE, 'utf-8');
  if (raw.trim() === '') return [];
  return JSON.parse(raw) as HistoryEntry[];
}

export async function writeHistory(history: HistoryEntry[]): Promise<void> {
  await fs.writeFile(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf-8');
}

export async function appendHistory(
  action: HistoryAction,
  todoSnapshot: Todo
): Promise<HistoryEntry> {
  const history = await readHistory();
  const entry: HistoryEntry = {
    historyId: crypto.randomUUID(),
    action,
    timestamp: new Date().toISOString(),
    todo: { ...todoSnapshot }
  };
  history.push(entry);
  await writeHistory(history);
  return entry;
}
