import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as crypto from 'node:crypto';
import {
  HistoryAction,
  HistoryEntry,
  Todo,
} from './interfaces/todo.interface.js';
import { CreateTodoDto } from './dto/create-todo.dto.js';
import { UpdateTodoDto } from './dto/update-todo.dto.js';

@Injectable()
export class TodosService implements OnModuleInit {
  private readonly dataDir = path.resolve(process.cwd(), 'data');
  private readonly dbFile = path.join(this.dataDir, 'todos.json');
  private readonly historyFile = path.join(this.dataDir, 'todos.history.json');

  async onModuleInit(): Promise<void> {
    await fs.mkdir(this.dataDir, { recursive: true });
    await this.ensureJsonArrayFile(this.dbFile);
    await this.ensureJsonArrayFile(this.historyFile);
  }

  private async ensureJsonArrayFile(filePath: string): Promise<void> {
    try {
      const raw = await fs.readFile(filePath, 'utf-8');
      if (raw.trim() === '') {
        await fs.writeFile(filePath, JSON.stringify([], null, 2), 'utf-8');
        return;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        throw new Error(
          `Invalid format in ${path.basename(filePath)}: expected an array`,
        );
      }
    } catch (err: unknown) {
      const nodeErr = err as NodeJS.ErrnoException;
      if (nodeErr.code === 'ENOENT') {
        await fs.writeFile(filePath, JSON.stringify([], null, 2), 'utf-8');
      } else {
        throw new Error(
          `${path.basename(filePath)} is corrupted and will not be overwritten: ${nodeErr.message}`,
        );
      }
    }
  }

  private async readTodos(): Promise<Todo[]> {
    const raw = await fs.readFile(this.dbFile, 'utf-8');
    if (raw.trim() === '') return [];
    return JSON.parse(raw) as Todo[];
  }

  private async writeTodos(todos: Todo[]): Promise<void> {
    await fs.writeFile(this.dbFile, JSON.stringify(todos, null, 2), 'utf-8');
  }

  async findHistory(): Promise<HistoryEntry[]> {
    const raw = await fs.readFile(this.historyFile, 'utf-8');
    if (raw.trim() === '') return [];
    return JSON.parse(raw) as HistoryEntry[];
  }

  private async writeHistory(history: HistoryEntry[]): Promise<void> {
    await fs.writeFile(
      this.historyFile,
      JSON.stringify(history, null, 2),
      'utf-8',
    );
  }

  private async appendHistory(
    action: HistoryAction,
    todoSnapshot: Todo,
  ): Promise<HistoryEntry> {
    const history = await this.findHistory();
    const entry: HistoryEntry = {
      historyId: crypto.randomUUID(),
      action,
      timestamp: new Date().toISOString(),
      todo: { ...todoSnapshot },
    };
    history.push(entry);
    await this.writeHistory(history);
    return entry;
  }

  async findAll(): Promise<Todo[]> {
    return this.readTodos();
  }

  async create(dto: CreateTodoDto): Promise<Todo> {
    const todos = await this.readTodos();
    const newTodo: Todo = {
      id: crypto.randomUUID(),
      title: dto.title,
      dueDate: dto.dueDate ?? null,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    todos.push(newTodo);
    await this.writeTodos(todos);
    await this.appendHistory('CREATED', newTodo);
    return newTodo;
  }

  async update(id: string, dto: UpdateTodoDto): Promise<Todo> {
    const todos = await this.readTodos();
    const index = todos.findIndex((t) => t.id === id);
    if (index === -1) {
      throw new NotFoundException(`Todo with ID "${id}" not found`);
    }

    const current = todos[index];
    if (dto.title !== undefined) current.title = dto.title;
    if (dto.dueDate !== undefined) current.dueDate = dto.dueDate;
    if (dto.completed !== undefined) current.completed = dto.completed;

    await this.writeTodos(todos);
    await this.appendHistory('UPDATED', current);
    return current;
  }

  async remove(id: string): Promise<void> {
    const todos = await this.readTodos();
    const index = todos.findIndex((t) => t.id === id);
    if (index === -1) {
      throw new NotFoundException(`Todo with ID "${id}" not found`);
    }

    const [deletedTodo] = todos.splice(index, 1);
    await this.writeTodos(todos);
    await this.appendHistory('DELETED', deletedTodo);
  }

  async removeCompleted(): Promise<void> {
    const todos = await this.readTodos();
    const completedTodos = todos.filter((t) => t.completed);
    const activeTodos = todos.filter((t) => !t.completed);

    await this.writeTodos(activeTodos);
    for (const item of completedTodos) {
      await this.appendHistory('CLEARED_COMPLETED', item);
    }
  }

  async clearHistory(): Promise<void> {
    await this.writeHistory([]);
  }

  async restoreFromHistory(historyId: string): Promise<Todo> {
    const history = await this.findHistory();
    const record = history.find((h) => h.historyId === historyId);
    if (!record) {
      throw new NotFoundException(
        `History record with ID "${historyId}" not found`,
      );
    }

    const todos = await this.readTodos();
    const restoredTodo: Todo = {
      id: crypto.randomUUID(),
      title: record.todo.title,
      dueDate: record.todo.dueDate ?? null,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    todos.push(restoredTodo);
    await this.writeTodos(todos);
    await this.appendHistory('RESTORED', restoredTodo);
    return restoredTodo;
  }
}
