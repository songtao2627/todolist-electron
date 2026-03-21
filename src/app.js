import { todoStore } from './store/todoStore.js';
import { TodoList } from './ui/todoList.js';
import { Dialog } from './ui/dialog.js';
import { showNotification } from './utils/notify.js';
import { detectCompactMode } from './utils/helpers.js';

class TodoApp {
  constructor() {
    this.store = todoStore;
    this.currentFilter = 'all';
    this.todoList = new TodoList();
    this.dialog = new Dialog({
      store: this.store,
      onRender: () => this.render()
    });
  }

  async init() {
    detectCompactMode();
    await this.initPinState();
    await this.store.loadData();

    this.bindDragEvents();
    this.bindWindowControls();
    this.bindEvents();
    this.render();

    document.body.classList.add('loaded');
    this.hideLoadingMask();
    showNotification('应用已就绪，开始添加任务吧。', 'success');
  }

  hideLoadingMask() {
    const mask = document.getElementById('loadingMask');
    if (!mask) return;

    mask.style.opacity = '0';
    setTimeout(() => {
      if (mask.parentNode) {
        mask.parentNode.removeChild(mask);
      }
    }, 300);
  }

  async initPinState() {
    const pinBtn = document.getElementById('pinBtn');
    if (!pinBtn || !window.electronAPI?.isAlwaysOnTop) return;

    try {
      const isPinned = await window.electronAPI.isAlwaysOnTop();
      this.updatePinButton(pinBtn, isPinned);
    } catch (error) {
      console.warn('获取置顶状态失败:', error);
    }
  }

  updatePinButton(button, isPinned) {
    if (!button) return;

    button.classList.toggle('active', isPinned);
    button.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4.76z"/>
      </svg>
    `;
    button.title = isPinned ? '已置顶，点击取消' : '未置顶，点击置顶';
  }

  bindWindowControls() {
    const pinBtn = document.getElementById('pinBtn');
    if (pinBtn && window.electronAPI?.toggleAlwaysOnTop) {
      pinBtn.addEventListener('click', async (event) => {
        event.preventDefault();
        event.stopPropagation();

        try {
          const isPinned = await window.electronAPI.toggleAlwaysOnTop();
          this.updatePinButton(pinBtn, isPinned);
          showNotification(isPinned ? '窗口已置顶' : '已取消置顶', 'success');
        } catch (error) {
          console.warn('切换置顶状态失败:', error);
          showNotification('切换置顶状态失败', 'error');
        }
      });
    }

    const closeBtn = document.getElementById('closeBtn');
    if (closeBtn && window.electronAPI?.hideWindow) {
      closeBtn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        window.electronAPI.hideWindow();
      });
    }
  }

  bindDragEvents() {
    const dragTarget = document.querySelector('.page-header') || document.querySelector('.drag-handle');
    if (!dragTarget || !window.electronAPI?.getWindowBounds || !window.electronAPI?.moveWindow) return;

    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let startPosX = 0;
    let startPosY = 0;

    const onMouseMove = (event) => {
      if (!isDragging) return;

      const deltaX = event.screenX - startX;
      const deltaY = event.screenY - startY;
      window.electronAPI.moveWindow(startPosX + deltaX, startPosY + deltaY);
    };

    const onMouseUp = () => {
      isDragging = false;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    dragTarget.addEventListener('mousedown', async (event) => {
      if (event.target.closest('button, input, select, a')) return;

      const bounds = await window.electronAPI.getWindowBounds();
      if (!bounds) return;

      event.preventDefault();
      isDragging = true;
      startX = event.screenX;
      startY = event.screenY;
      startPosX = bounds.x;
      startPosY = bounds.y;

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    });
  }

  bindEvents() {
    document.getElementById('addTaskForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      this.addTask();
    });

    document.querySelectorAll('.filter-btn').forEach((button) => {
      button.addEventListener('click', () => this.setFilter(button.dataset.filter));
    });

    document.getElementById('clearCompletedBtn')?.addEventListener('click', () => this.dialog.clearCompleted());
    document.getElementById('exportDataBtn')?.addEventListener('click', () => this.exportData());
    document.getElementById('importDataBtn')?.addEventListener('click', () => this.importData());

    document.addEventListener('keydown', (event) => {
      if (event.ctrlKey && event.key === 'Enter' && document.activeElement === document.getElementById('taskInput')) {
        this.addTask();
      }
    });
  }

  addTask() {
    const taskInput = document.getElementById('taskInput');
    const taskPriority = document.getElementById('taskPriority');
    const content = taskInput?.value.trim();

    if (!content) {
      showNotification('请输入任务内容', 'warning');
      taskInput?.focus();
      return;
    }

    this.store.addTask(content, taskPriority?.value ?? 'medium');
    this.store.saveData();
    this.render();

    taskInput.value = '';
    taskInput.focus();
    showNotification('任务添加成功', 'success');
  }

  toggleTask(taskId) {
    const task = this.store.toggleTask(taskId);
    if (!task) return;

    this.store.saveData();
    this.render();
    showNotification(task.completed ? '任务已标记为完成' : '任务已恢复为未完成', 'success');
  }

  editTask(taskId) {
    this.dialog.editTask(taskId);
  }

  deleteTask(taskId) {
    this.dialog.deleteTask(taskId);
  }

  setFilter(filter) {
    this.currentFilter = filter;
    document.querySelectorAll('.filter-btn').forEach((button) => {
      button.classList.toggle('active', button.dataset.filter === filter);
    });
    this.render();
  }

  exportData() {
    if (this.store.tasks.length === 0) {
      showNotification('没有可导出的数据', 'warning');
      return;
    }

    const dataBlob = new Blob([this.store.exportToJson()], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `todolist-export-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showNotification('数据导出成功', 'success');
  }

  importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.addEventListener('change', (event) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        const result = this.store.importFromJson(loadEvent.target?.result);
        if (!result.success) {
          showNotification(`导入失败：${result.error}`, 'error');
          return;
        }

        if (result.count === 0) {
          showNotification('没有新的任务可导入', 'warning');
          return;
        }

        this.store.mergeTasks(result.tasks);
        this.store.saveData();
        this.render();
        showNotification(`成功导入 ${result.count} 个任务`, 'success');
      };

      reader.readAsText(file);
    });

    input.click();
  }

  render() {
    this.todoList.render(this.store.getFilteredTasks(this.currentFilter), {
      onToggle: (taskId) => this.toggleTask(taskId),
      onEdit: (taskId) => this.editTask(taskId),
      onDelete: (taskId) => this.deleteTask(taskId)
    });
    this.updateStats();
  }

  updateStats() {
    const stats = this.store.getStats();
    const mappings = {
      totalTasks: stats.total,
      completedTasks: stats.completed,
      activeTasks: stats.active,
      highPriorityTasks: stats.highPriority
    };

    Object.entries(mappings).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) {
        element.textContent = String(value);
      }
    });
  }
}

window.addEventListener('load', async () => {
  const app = new TodoApp();
  window.todoApp = app;

  try {
    await app.init();
  } catch (error) {
    console.error('TodoApp 初始化失败:', error);
    showNotification('应用初始化失败，请检查控制台日志。', 'error');
  }
});
