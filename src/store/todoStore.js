export class TodoStore {
  constructor() {
    this.tasks = [];
    this.storageKey = 'todolist-data';
  }

  addTask(content, priority = 'medium') {
    const task = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      content,
      priority,
      completed: false,
      createdAt: new Date().toISOString()
    };

    this.tasks.unshift(task);
    return task;
  }

  toggleTask(taskId) {
    const task = this.tasks.find((item) => item.id === taskId);
    if (!task) return null;

    task.completed = !task.completed;
    return task;
  }

  updateTask(taskId, updates) {
    const task = this.tasks.find((item) => item.id === taskId);
    if (!task) return null;

    Object.assign(task, updates);
    return task;
  }

  deleteTask(taskId) {
    const index = this.tasks.findIndex((item) => item.id === taskId);
    if (index === -1) return false;

    this.tasks.splice(index, 1);
    return true;
  }

  clearCompleted() {
    const before = this.tasks.length;
    this.tasks = this.tasks.filter((task) => !task.completed);
    return before - this.tasks.length;
  }

  getFilteredTasks(filter = 'all') {
    switch (filter) {
      case 'active':
        return this.tasks.filter((task) => !task.completed);
      case 'completed':
        return this.tasks.filter((task) => task.completed);
      case 'high':
        return this.tasks.filter((task) => task.priority === 'high');
      default:
        return [...this.tasks];
    }
  }

  getStats() {
    const total = this.tasks.length;
    const completed = this.tasks.filter((task) => task.completed).length;
    const active = total - completed;
    const highPriority = this.tasks.filter((task) => task.priority === 'high').length;

    return { total, completed, active, highPriority };
  }

  syncToLocalStorage() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.tasks));
  }

  saveData() {
    try {
      this.syncToLocalStorage();

      if (window.electronAPI?.saveData) {
        window.electronAPI.saveData(this.tasks).catch((error) => {
          console.warn('写入 Electron 数据文件失败，已退回 localStorage:', error);
        });
      }

      return true;
    } catch (error) {
      console.error('保存数据失败:', error);
      return false;
    }
  }

  async loadData() {
    try {
      const localData = localStorage.getItem(this.storageKey);
      if (localData) {
        this.tasks = JSON.parse(localData);
      }

      if (window.electronAPI?.loadData) {
        const result = await window.electronAPI.loadData();
        if (result.success && Array.isArray(result.data)) {
          this.tasks = result.data;
          this.syncToLocalStorage();
        }
      }

      return true;
    } catch (error) {
      console.error('加载数据失败:', error);
      this.tasks = [];
      return false;
    }
  }

  exportToJson() {
    return JSON.stringify(this.tasks, null, 2);
  }

  importFromJson(jsonString) {
    try {
      const importedTasks = JSON.parse(jsonString);
      if (!Array.isArray(importedTasks)) {
        throw new Error('导入文件不是任务数组');
      }

      const isValid = importedTasks.every((task) => (
        task &&
        typeof task.id === 'string' &&
        typeof task.content === 'string' &&
        typeof task.priority === 'string' &&
        typeof task.completed === 'boolean'
      ));

      if (!isValid) {
        throw new Error('任务数据结构不正确');
      }

      const existingIds = new Set(this.tasks.map((task) => task.id));
      const newTasks = importedTasks.filter((task) => !existingIds.has(task.id));
      return { success: true, count: newTasks.length, tasks: newTasks };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  mergeTasks(newTasks) {
    this.tasks = [...this.tasks, ...newTasks];
  }
}

export const todoStore = new TodoStore();
