import http from 'node:http';
import crypto from 'node:crypto';
import {
    initDb,
    readTodos,
    writeTodos,
    readHistory,
    writeHistory,
    appendHistory
} from './storage.js';

const HOST = '127.0.0.1';
const PORT = 3000;

function setCorsHeaders(res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function sendJson(res, statusCode, data) {
    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
}

function parseBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', (chunk) => {
            body += chunk.toString();
        });
        req.on('end', () => {
            if (!body) return resolve({});
            try {
                resolve(JSON.parse(body));
            } catch {
                reject(new Error('Invalid JSON'));
            }
        });
        req.on('error', reject);
    });
}

const server = http.createServer(async (req, res) => {
    setCorsHeaders(res);

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        return res.end();
    }

    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    try {
        // 1. Collection routes: /api/todos
        if (pathname === '/api/todos') {
            if (req.method === 'GET') {
                const todos = await readTodos();
                return sendJson(res, 200, todos);
            }

            if (req.method === 'POST') {
                const body = await parseBody(req);
                const title = typeof body.title === 'string' ? body.title.trim() : '';
                const dueDate = typeof body.dueDate === 'string' && body.dueDate ? body.dueDate : null;

                if (!title) {
                    return sendJson(res, 400, { error: 'Title is required' });
                }

                const todos = await readTodos();
                const newTodo = {
                    id: crypto.randomUUID(),
                    title,
                    dueDate,
                    completed: false,
                    createdAt: new Date().toISOString()
                };

                todos.push(newTodo);
                await writeTodos(todos);
                await appendHistory('CREATED', newTodo);
                return sendJson(res, 201, newTodo);
            }

            // Bulk delete completed tasks: DELETE /api/todos?completed=true
            if (req.method === 'DELETE' && url.searchParams.get('completed') === 'true') {
                const todos = await readTodos();
                const completedTodos = todos.filter((t) => t.completed);
                const activeTodos = todos.filter((t) => !t.completed);

                await writeTodos(activeTodos);
                for (const item of completedTodos) {
                    await appendHistory('CLEARED_COMPLETED', item);
                }

                res.writeHead(204);
                return res.end();
            }
        }

        // 2. History collection routes: /api/todos/history
        if (pathname === '/api/todos/history') {
            if (req.method === 'GET') {
                const history = await readHistory();
                return sendJson(res, 200, history);
            }

            if (req.method === 'DELETE') {
                await writeHistory([]);
                res.writeHead(204);
                return res.end();
            }
        }

        // 3. Restore a task from history: POST /api/todos/restore/:historyId
        if (req.method === 'POST' && pathname.startsWith('/api/todos/restore/')) {
            const historyId = pathname.slice('/api/todos/restore/'.length);
            if (!historyId || historyId.includes('/')) {
                return sendJson(res, 404, { error: 'Route not found' });
            }

            const history = await readHistory();
            const record = history.find((h) => h.historyId === historyId);
            if (!record) {
                return sendJson(res, 404, { error: 'History record not found' });
            }

            const todos = await readTodos();
            const restoredTodo = {
                id: crypto.randomUUID(),
                title: record.todo.title,
                dueDate: record.todo.dueDate ?? null,
                completed: false,
                createdAt: new Date().toISOString()
            };

            todos.push(restoredTodo);
            await writeTodos(todos);
            await appendHistory('RESTORED', restoredTodo);
            return sendJson(res, 201, restoredTodo);
        }

        // 4. Single-item routes: /api/todos/:id (updates or deletes ANY task)
        if (pathname.startsWith('/api/todos/')) {
            const id = pathname.slice('/api/todos/'.length);
            if (!id || id.includes('/')) {
                return sendJson(res, 404, { error: 'Route not found' });
            }

            const todos = await readTodos();
            const index = todos.findIndex((t) => t.id === id);

            if (index === -1) {
                return sendJson(res, 404, { error: 'Todo not found' });
            }

            if (req.method === 'PATCH') {
                const body = await parseBody(req);
                const current = todos[index];

                if (body.title !== undefined) {
                    const trimmed = typeof body.title === 'string' ? body.title.trim() : '';
                    if (!trimmed) {
                        return sendJson(res, 400, { error: 'Title cannot be empty' });
                    }
                    current.title = trimmed;
                }

                if (body.dueDate !== undefined) {
                    current.dueDate = typeof body.dueDate === 'string' && body.dueDate ? body.dueDate : null;
                }

                if (typeof body.completed === 'boolean') {
                    current.completed = body.completed;
                }

                await writeTodos(todos);
                await appendHistory('UPDATED', current);
                return sendJson(res, 200, current);
            }

            if (req.method === 'DELETE') {
                const [deletedTodo] = todos.splice(index, 1);
                await writeTodos(todos);
                await appendHistory('DELETED', deletedTodo);
                res.writeHead(204);
                return res.end();
            }
        }

        // 5. Graceful shutdown endpoint: POST /api/shutdown
        if (req.method === 'POST' && pathname === '/api/shutdown') {
            sendJson(res, 200, { message: 'Server shutting down...' });
            console.log('Shutdown requested by frontend. Closing server...');
            server.close(() => {
                process.exit(0);
            });
            // Fallback exit in case keep-alive connections hold server.close() open
            setTimeout(() => process.exit(0), 500);
            return;
        }

        sendJson(res, 404, { error: 'Route not found' });
    } catch (err) {
        const status = err.message === 'Invalid JSON' ? 400 : 500;
        sendJson(res, status, { error: err.message });
    }
});

await initDb();
server.listen(PORT, () => {
    console.log(`Vanilla JS API server running at http://${HOST}:${PORT}`);
});
