import { escapeHtml, formatDate, PRIORITY_TEXT } from '../utils/helpers.js';

export class TodoList {
  constructor(options = {}) {
    this.taskListEl = options.taskListEl || document.getElementById('taskList');
    this.emptyStateEl = options.emptyStateEl || document.getElementById('emptyState');
    this.taskCountEl = options.taskCountEl || document.getElementById('taskCount');
    this.handlers = {};
    this.isBound = false;

    this.bindTaskEvents();
  }

  render(tasks, handlers = {}) {
    if (!this.taskListEl) return;

    this.handlers = handlers;
    const items = Array.isArray(tasks) ? tasks : [];

    if (this.taskCountEl) {
      this.taskCountEl.textContent = `共 ${items.length} 个任务`;
    }

    this.taskListEl.innerHTML = '';

    if (items.length === 0) {
      if (this.emptyStateEl) {
        this.emptyStateEl.style.display = 'block';
      }
      return;
    }

    if (this.emptyStateEl) {
      this.emptyStateEl.style.display = 'none';
    }

    items.forEach((task) => {
      this.taskListEl.appendChild(this.createTaskElement(task));
    });
  }

  createTaskElement(task) {
    const div = document.createElement('div');
    div.className = `task-item ${task.completed ? 'completed' : ''}`;
    div.dataset.id = task.id;

    div.innerHTML = `
      <div class="task-checkbox ${task.completed ? 'checked' : ''}" data-role="toggle"></div>
      <div class="task-content">${escapeHtml(task.content)}</div>
      <div class="task-priority priority-${task.priority}">${PRIORITY_TEXT[task.priority] ?? '中'}</div>
      <div class="task-date">${formatDate(task.createdAt)}</div>
      <div class="task-actions">
        <button class="task-action-btn edit" data-role="edit" title="编辑">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
        </button>
        <button class="task-action-btn delete" data-role="delete" title="删除">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
    `;

    return div;
  }

  bindTaskEvents() {
    if (!this.taskListEl || this.isBound) return;

    this.taskListEl.addEventListener('click', (event) => {
      const taskItem = event.target.closest('.task-item');
      if (!taskItem) return;

      const taskId = taskItem.dataset.id;
      if (event.target.closest('[data-role="toggle"]')) {
        this.handlers.onToggle?.(taskId);
        return;
      }

      if (event.target.closest('[data-role="edit"]')) {
        this.handlers.onEdit?.(taskId);
        return;
      }

      if (event.target.closest('[data-role="delete"]')) {
        this.handlers.onDelete?.(taskId);
      }
    });

    this.isBound = true;
  }
}

export default TodoList;
