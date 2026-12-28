import {
    fetchTodos,
    fetchHistory,
    createTodo,
    updateTodo,
    removeTodo,
    clearCompletedTodos,
    restoreHistoryTodo,
    clearHistory,
    shutdownServer
} from './api.js';

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const dateInput = document.getElementById('todo-date');

const viewGroup = document.getElementById('view-group');
const currentCountEl = document.getElementById('current-count');
const historyCountEl = document.getElementById('history-count');

const currentToolbar = document.getElementById('current-toolbar');
const filterGroup = document.getElementById('filter-group');
const sortBtn = document.getElementById('sort-btn');
const clearCompletedBtn = document.getElementById('clear-completed-btn');
const clearHistoryBtn = document.getElementById('clear-history-btn');
const taskCounter = document.getElementById('task-counter');
const statusMsg = document.getElementById('status-msg');

const currentSection = document.getElementById('current-section');
const currentHeading = document.getElementById('current-heading');
const todoList = document.getElementById('todo-list');

const historySection = document.getElementById('history-section');
const historyHeading = document.getElementById('history-heading');
const historyList = document.getElementById('history-list');

// 2. Grab the button reference at the top:
const stopAppBtn = document.getElementById('stop-app-btn');

let todos = [];
let history = [];
let currentView = 'current'; // 'current' | 'history' | 'both'
let currentFilter = 'all';   // 'all' | 'active' | 'completed'
let sortByDate = false;
let editingId = null;

function showError(message) {
    statusMsg.textContent = message;
}

function clearError() {
    statusMsg.textContent = '';
}

function isOverdue(dueDate, completed) {
    if (!dueDate || completed) return false;
    const today = new Date().toISOString().split('T')[0];
    return dueDate < today;
}

function formatTimestamp(iso) {
    try {
        return new Date(iso).toLocaleString([], {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch {
        return iso;
    }
}

function getVisibleTodos() {
    let result = todos;
    if (currentFilter === 'active') result = todos.filter((t) => !t.completed);
    if (currentFilter === 'completed') result = todos.filter((t) => t.completed);

    if (!sortByDate) return result;

    return [...result].sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
    });
}

function updateLayoutAndCounters() {
    const remaining = todos.filter((t) => !t.completed).length;
    const completedCount = todos.length - remaining;

    currentCountEl.textContent = String(todos.length);
    historyCountEl.textContent = String(history.length);

    const showCurrent = currentView === 'current' || currentView === 'both';
    const showHistory = currentView === 'history' || currentView === 'both';

    currentSection.hidden = !showCurrent;
    historySection.hidden = !showHistory;

    currentHeading.hidden = currentView !== 'both';
    historyHeading.hidden = currentView !== 'both';

    currentToolbar.hidden = !showCurrent;
    taskCounter.hidden = !showCurrent;
    taskCounter.textContent = `${remaining} ${remaining === 1 ? 'task' : 'tasks'} remaining`;

    clearCompletedBtn.hidden = !showCurrent || completedCount === 0;
    clearHistoryBtn.hidden = !showHistory || history.length === 0;
}

function renderCurrentTodos() {
    todoList.innerHTML = '';
    const visibleTodos = getVisibleTodos();

    if (visibleTodos.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'empty-state';
        empty.textContent =
            todos.length === 0 ? 'No current tasks in todos.json.' : `No ${currentFilter} tasks.`;
        todoList.appendChild(empty);
        return;
    }

    for (const todo of visibleTodos) {
        const li = document.createElement('li');
        li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
        li.dataset.id = todo.id;

        // Inline Edit Mode
        if (editingId === todo.id) {
            const editInputs = document.createElement('div');
            editInputs.className = 'edit-inputs';

            const titleField = document.createElement('input');
            titleField.type = 'text';
            titleField.className = 'edit-title-input';
            titleField.value = todo.title;

            const dateField = document.createElement('input');
            dateField.type = 'date';
            dateField.className = 'edit-date-input';
            dateField.value = todo.dueDate || '';

            editInputs.append(titleField, dateField);

            const actions = document.createElement('div');
            actions.className = 'item-actions';

            const saveBtn = document.createElement('button');
            saveBtn.type = 'button';
            saveBtn.className = 'action-btn save-btn';
            saveBtn.textContent = 'Save';
            saveBtn.dataset.action = 'save';

            const cancelBtn = document.createElement('button');
            cancelBtn.type = 'button';
            cancelBtn.className = 'action-btn';
            cancelBtn.textContent = 'Cancel';
            cancelBtn.dataset.action = 'cancel';

            actions.append(saveBtn, cancelBtn);
            li.append(editInputs, actions);
            todoList.appendChild(li);
            titleField.focus();
            continue;
        }

        // Standard View Mode
        const label = document.createElement('label');
        label.className = 'todo-label';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = todo.completed;
        checkbox.dataset.action = 'toggle';

        const content = document.createElement('div');
        content.className = 'todo-content';

        const span = document.createElement('span');
        span.className = 'todo-title';
        span.textContent = todo.title;
        content.appendChild(span);

        if (todo.dueDate) {
            const badge = document.createElement('span');
            const overdue = isOverdue(todo.dueDate, todo.completed);
            badge.className = `due-badge ${overdue ? 'overdue' : ''}`;
            badge.textContent = overdue ? `Overdue: ${todo.dueDate}` : `Due: ${todo.dueDate}`;
            content.appendChild(badge);
        }

        label.append(checkbox, content);

        const actions = document.createElement('div');
        actions.className = 'item-actions';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'action-btn edit-btn';
        editBtn.textContent = 'Edit';
        editBtn.dataset.action = 'edit';

        // Deletes ANY task (completed or uncompleted)
        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'action-btn delete-btn';
        deleteBtn.textContent = 'Delete';
        deleteBtn.dataset.action = 'delete';

        actions.append(editBtn, deleteBtn);
        li.append(label, actions);
        todoList.appendChild(li);
    }
}

function renderHistory() {
    historyList.innerHTML = '';

    if (history.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'empty-state';
        empty.textContent = 'No history entries in todos.history.json yet.';
        historyList.appendChild(empty);
        return;
    }

    const newestFirst = [...history].reverse();

    for (const entry of newestFirst) {
        const li = document.createElement('li');
        li.className = 'todo-item';
        li.dataset.historyId = entry.historyId;

        const content = document.createElement('div');
        content.className = 'todo-content';

        const titleSpan = document.createElement('span');
        titleSpan.className = 'todo-title';
        titleSpan.textContent = entry.todo.title;

        const metaRow = document.createElement('div');
        metaRow.className = 'meta-row';

        const actionBadge = document.createElement('span');
        const actionLower = entry.action.toLowerCase();
        actionBadge.className = `action-badge ${actionLower.includes('delete') || actionLower.includes('clear')
                ? 'deleted'
                : actionLower.includes('create') || actionLower.includes('restore')
                    ? 'created'
                    : ''
            }`;
        actionBadge.textContent = entry.action;

        const timeSpan = document.createElement('span');
        timeSpan.className = 'timestamp-text';
        timeSpan.textContent = formatTimestamp(entry.timestamp);

        metaRow.append(actionBadge, timeSpan);

        if (entry.todo.dueDate) {
            const dueBadge = document.createElement('span');
            dueBadge.className = 'due-badge';
            dueBadge.textContent = `Due: ${entry.todo.dueDate}`;
            metaRow.appendChild(dueBadge);
        }

        content.append(titleSpan, metaRow);

        const actions = document.createElement('div');
        actions.className = 'item-actions';

        const restoreBtn = document.createElement('button');
        restoreBtn.type = 'button';
        restoreBtn.className = 'action-btn restore-btn';
        restoreBtn.textContent = 'Restore';
        restoreBtn.dataset.action = 'restore';

        actions.appendChild(restoreBtn);
        li.append(content, actions);
        historyList.appendChild(li);
    }
}

function renderAll() {
    updateLayoutAndCounters();
    renderCurrentTodos();
    renderHistory();
}

async function syncAllData() {
    const [latestTodos, latestHistory] = await Promise.all([fetchTodos(), fetchHistory()]);
    todos = latestTodos;
    history = latestHistory;
    renderAll();
}

async function handleFormSubmit(event) {
    event.preventDefault();
    clearError();

    const title = input.value.trim();
    const dueDate = dateInput.value || null;
    if (!title) return;

    try {
        await createTodo(title, dueDate);
        input.value = '';
        dateInput.value = '';
        await syncAllData();
    } catch (err) {
        showError(err.message);
    }
}

async function handleTodoListClick(event) {
    const action = event.target.dataset.action;
    if (!action) return;

    const li = event.target.closest('.todo-item');
    if (!li) return;

    const id = li.dataset.id;
    clearError();

    try {
        if (action === 'toggle') {
            const current = todos.find((t) => t.id === id);
            if (!current) return;
            await updateTodo(id, { completed: !current.completed });
            await syncAllData();
        } else if (action === 'edit') {
            editingId = id;
            renderCurrentTodos();
        } else if (action === 'cancel') {
            editingId = null;
            renderCurrentTodos();
        } else if (action === 'save') {
            const newTitle = li.querySelector('.edit-title-input').value.trim();
            const newDate = li.querySelector('.edit-date-input').value || null;
            if (!newTitle) {
                showError('Task title cannot be empty.');
                return;
            }
            await updateTodo(id, { title: newTitle, dueDate: newDate });
            editingId = null;
            await syncAllData();
        } else if (action === 'delete') {
            await removeTodo(id);
            if (editingId === id) editingId = null;
            await syncAllData();
        }
    } catch (err) {
        showError(err.message);
    }
}
async function handleHistoryListClick(event) {
    const action = event.target.dataset.action;
    if (action !== 'restore') return;
    const li = event.target.closest('.todo-item');
    const historyId = li?.dataset.historyId;
    if (!historyId) return;
    clearError();
    try {
        await restoreHistoryTodo(historyId);
        await syncAllData();
    } catch (err) {
        showError(err.message);
    }
}
function handleViewClick(event) {
    const btn = event.target.closest('.view-btn');
    if (!btn) return;
    currentView = btn.dataset.view;
    editingId = null;
    for (const button of viewGroup.querySelectorAll('.view-btn')) {
        button.classList.toggle('active', button.dataset.view === currentView);
    }
    renderAll();
}
function handleFilterClick(event) {
    const btn = event.target.closest('.filter-btn');
    if (!btn) return;
    currentFilter = btn.dataset.filter;
    editingId = null;
    for (const button of filterGroup.querySelectorAll('.filter-btn')) {
        button.classList.toggle('active', button.dataset.filter === currentFilter);
    }
    renderCurrentTodos();
}
function handleSortToggle() {
    sortByDate = !sortByDate;
    sortBtn.textContent = sortByDate ? 'Sort: Due Date' : 'Sort: Default';
    sortBtn.classList.toggle('active', sortByDate);
    renderCurrentTodos();
}
async function handleClearCompleted() {
    clearError();
    try {
        await clearCompletedTodos();
        if (editingId && !todos.some((t) => t.id === editingId && !t.completed)) {
            editingId = null;
        }
        await syncAllData();
    } catch (err) {
        showError(err.message);
    }
}
async function handleClearHistory() {
    clearError();
    try {
        await clearHistory();
        await syncAllData();
    } catch (err) {
        showError(err.message);
    }
}

// 3. Add the handler and event listener at the bottom:
async function handleStopApp() {
  const confirmed = window.confirm(
    'Are you sure you want to stop the backend server and close the application?'
  );
  if (!confirmed) return;

  clearError();
  try {
    await shutdownServer();
    const container = document.querySelector('.container');
    container.innerHTML = `
      <div class="stopped-screen">
        <h2>Application Stopped</h2>
        <p>The backend server has shut down safely and saved all tasks. You may now close this browser tab.</p>
      </div>
    `;
  } catch (err) {
    showError(err.message);
  }
}


async function initApp() {
    try {
        await syncAllData();
    } catch {
        showError('Cannot connect to backend API on port 3000.');
    }
}
form.addEventListener('submit', handleFormSubmit);
todoList.addEventListener('click', handleTodoListClick);
historyList.addEventListener('click', handleHistoryListClick);
viewGroup.addEventListener('click', handleViewClick);
filterGroup.addEventListener('click', handleFilterClick);
sortBtn.addEventListener('click', handleSortToggle);
clearCompletedBtn.addEventListener('click', handleClearCompleted);
clearHistoryBtn.addEventListener('click', handleClearHistory);
initApp();

stopAppBtn.addEventListener('click', handleStopApp);