/**
 * TodoList 中文版 - 主应用逻辑
 * 实现完整的Todo List功能：增删改查、过滤、统计、数据持久化
 */

// 应用状态
class TodoApp {
  constructor() {
    // 任务数据
    this.tasks = [];
    // 当前过滤器
    this.currentFilter = 'all';
    // 存储键名
    this.storageKey = 'todolist-data';
    
    // 初始化应用
    this.init();
  }

  /**
   * 初始化应用
   */
  init() {
    // 加载数据
    this.loadData();
    
    // 绑定事件
    this.bindEvents();
    
    // 初始渲染
    this.render();
    
    // 显示欢迎消息
    this.showNotification('应用已就绪，开始添加您的任务吧！', 'success');
  }

  /**
   * 绑定事件监听器
   */
  bindEvents() {
    // 添加任务表单
    const addTaskForm = document.getElementById('addTaskForm');
    if (addTaskForm) {
      addTaskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.addTask();
      });
    }

    // 过滤按钮
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const filter = e.target.dataset.filter;
        this.setFilter(filter);
      });
    });

    // 清除已完成按钮
    const clearCompletedBtn = document.getElementById('clearCompletedBtn');
    if (clearCompletedBtn) {
      clearCompletedBtn.addEventListener('click', () => {
        this.clearCompleted();
      });
    }

    // 导出数据按钮
    const exportDataBtn = document.getElementById('exportDataBtn');
    if (exportDataBtn) {
      exportDataBtn.addEventListener('click', () => {
        this.exportData();
      });
    }

    // 导入数据按钮
    const importDataBtn = document.getElementById('importDataBtn');
    if (importDataBtn) {
      importDataBtn.addEventListener('click', () => {
        this.importData();
      });
    }

    // 任务列表事件委托
    const taskList = document.getElementById('taskList');
    if (taskList) {
      taskList.addEventListener('click', (e) => {
        const target = e.target;
        const taskItem = target.closest('.task-item');
        
        if (!taskItem) return;
        
        const taskId = taskItem.dataset.id;
        
        // 点击复选框切换状态
        if (target.classList.contains('task-checkbox')) {
          this.toggleTask(taskId);
        }
        
        // 点击编辑按钮
        if (target.classList.contains('edit')) {
          this.editTask(taskId);
        }
        
        // 点击删除按钮
        if (target.classList.contains('delete')) {
          this.deleteTask(taskId);
        }
      });
    }

    // 键盘快捷键
    document.addEventListener('keydown', (e) => {
      // Ctrl+Enter 添加任务
      if (e.ctrlKey && e.key === 'Enter') {
        const taskInput = document.getElementById('taskInput');
        if (document.activeElement === taskInput) {
          this.addTask();
        }
      }
    });
  }

  /**
   * 添加新任务
   */
  addTask() {
    const taskInput = document.getElementById('taskInput');
    const taskPriority = document.getElementById('taskPriority');
    
    const content = taskInput.value.trim();
    if (!content) {
      this.showNotification('请输入任务内容', 'warning');
      taskInput.focus();
      return;
    }

    const priority = taskPriority.value;
    
    const task = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      content: content,
      priority: priority,
      completed: false,
      createdAt: new Date().toISOString()
    };

    this.tasks.unshift(task); // 添加到开头
    this.saveData();
    this.render();
    
    // 清空输入框
    taskInput.value = '';
    taskInput.focus();
    
    this.showNotification('任务添加成功！', 'success');
  }

  /**
   * 切换任务完成状态
   */
  toggleTask(taskId) {
    const task = this.tasks.find(t => t.id === taskId);
    if (task) {
      task.completed = !task.completed;
      this.saveData();
      this.render();
      
      const message = task.completed ? '任务标记为已完成' : '任务标记为未完成';
      this.showNotification(message, 'success');
    }
  }

  /**
   * 编辑任务
   */
  editTask(taskId) {
    const task = this.tasks.find(t => t.id === taskId);
    if (!task) return;

    // 创建编辑对话框
    const dialog = document.createElement('div');
    dialog.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    dialog.innerHTML = `
      <div class="bg-white rounded-2xl p-6 w-96 max-w-full mx-4 shadow-2xl">
        <h3 class="text-lg font-semibold text-teal-800 mb-4">编辑任务</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-teal-700 mb-2">任务内容</label>
            <input 
              type="text" 
              id="editTaskInput" 
              value="${task.content}"
              class="w-full px-4 py-3 border border-teal-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-200"
            >
          </div>
          <div>
            <label class="block text-sm font-medium text-teal-700 mb-2">优先级</label>
            <select 
              id="editTaskPriority" 
              class="w-full px-4 py-3 border border-teal-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-200"
            >
              <option value="low" ${task.priority === 'low' ? 'selected' : ''}>低优先级</option>
              <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>中优先级</option>
              <option value="high" ${task.priority === 'high' ? 'selected' : ''}>高优先级</option>
            </select>
          </div>
        </div>
        <div class="flex justify-end gap-3 mt-6">
          <button id="cancelEditBtn" class="px-4 py-2 border border-teal-300 text-teal-700 rounded-lg hover:bg-teal-50 transition-all duration-200">
            取消
          </button>
          <button id="saveEditBtn" class="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-all duration-200">
            保存
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(dialog);

    // 绑定对话框事件
    const cancelEditBtn = dialog.querySelector('#cancelEditBtn');
    const saveEditBtn = dialog.querySelector('#saveEditBtn');
    const editTaskInput = dialog.querySelector('#editTaskInput');

    const closeDialog = () => {
      document.body.removeChild(dialog);
    };

    cancelEditBtn.addEventListener('click', closeDialog);
    
    saveEditBtn.addEventListener('click', () => {
      const newContent = editTaskInput.value.trim();
      const newPriority = dialog.querySelector('#editTaskPriority').value;
      
      if (!newContent) {
        this.showNotification('任务内容不能为空', 'warning');
        return;
      }

      task.content = newContent;
      task.priority = newPriority;
      
      this.saveData();
      this.render();
      closeDialog();
      
      this.showNotification('任务更新成功！', 'success');
    });

    // 点击遮罩层关闭
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) {
        closeDialog();
      }
    });

    // 自动聚焦输入框
    setTimeout(() => {
      editTaskInput.focus();
      editTaskInput.select();
    }, 100);
  }

  /**
   * 删除任务
   */
  deleteTask(taskId) {
    // 创建确认对话框
    const dialog = document.createElement('div');
    dialog.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    dialog.innerHTML = `
      <div class="bg-white rounded-2xl p-6 w-80 max-w-full mx-4 shadow-2xl">
        <div class="text-center">
          <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg class="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
            </svg>
          </div>
          <h3 class="text-lg font-semibold text-teal-800 mb-2">确认删除</h3>
          <p class="text-gray-600 mb-6">确定要删除这个任务吗？此操作无法撤销。</p>
          <div class="flex justify-center gap-3">
            <button id="cancelDeleteBtn" class="px-4 py-2 border border-teal-300 text-teal-700 rounded-lg hover:bg-teal-50 transition-all duration-200">
              取消
            </button>
            <button id="confirmDeleteBtn" class="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all duration-200">
              删除
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(dialog);

    // 绑定对话框事件
    const cancelDeleteBtn = dialog.querySelector('#cancelDeleteBtn');
    const confirmDeleteBtn = dialog.querySelector('#confirmDeleteBtn');

    const closeDialog = () => {
      document.body.removeChild(dialog);
    };

    cancelDeleteBtn.addEventListener('click', closeDialog);
    
    confirmDeleteBtn.addEventListener('click', () => {
      this.tasks = this.tasks.filter(t => t.id !== taskId);
      this.saveData();
      this.render();
      closeDialog();
      
      this.showNotification('任务已删除', 'success');
    });

    // 点击遮罩层关闭
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) {
        closeDialog();
      }
    });
  }

  /**
   * 设置过滤器
   */
  setFilter(filter) {
    this.currentFilter = filter;
    
    // 更新按钮状态
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
      if (btn.dataset.filter === filter) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
    
    this.render();
  }

  /**
   * 清除所有已完成任务
   */
  clearCompleted() {
    const completedCount = this.tasks.filter(t => t.completed).length;
    
    if (completedCount === 0) {
      this.showNotification('没有已完成的任务', 'warning');
      return;
    }

    // 创建确认对话框
    const dialog = document.createElement('div');
    dialog.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    dialog.innerHTML = `
      <div class="bg-white rounded-2xl p-6 w-80 max-w-full mx-4 shadow-2xl">
        <div class="text-center">
          <div class="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg class="w-8 h-8 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"></path>
            </svg>
          </div>
          <h3 class="text-lg font-semibold text-teal-800 mb-2">清除已完成任务</h3>
          <p class="text-gray-600 mb-6">确定要清除 ${completedCount} 个已完成的任务吗？</p>
          <div class="flex justify-center gap-3">
            <button id="cancelClearBtn" class="px-4 py-2 border border-teal-300 text-teal-700 rounded-lg hover:bg-teal-50 transition-all duration-200">
              取消
            </button>
            <button id="confirmClearBtn" class="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-all duration-200">
              确认清除
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(dialog);

    // 绑定对话框事件
    const cancelClearBtn = dialog.querySelector('#cancelClearBtn');
    const confirmClearBtn = dialog.querySelector('#confirmClearBtn');

    const closeDialog = () => {
      document.body.removeChild(dialog);
    };

    cancelClearBtn.addEventListener('click', closeDialog);
    
    confirmClearBtn.addEventListener('click', () => {
      this.tasks = this.tasks.filter(t => !t.completed);
      this.saveData();
      this.render();
      closeDialog();
      
      this.showNotification(`已清除 ${completedCount} 个已完成任务`, 'success');
    });

    // 点击遮罩层关闭
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) {
        closeDialog();
      }
    });
  }

  /**
   * 导出数据
   */
  exportData() {
    if (this.tasks.length === 0) {
      this.showNotification('没有数据可以导出', 'warning');
      return;
    }

    const dataStr = JSON.stringify(this.tasks, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `todolist-export-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    this.showNotification('数据导出成功！', 'success');
  }

  /**
   * 导入数据
   */
  importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const importedTasks = JSON.parse(event.target.result);
          
          // 验证数据格式
          if (!Array.isArray(importedTasks)) {
            throw new Error('数据格式不正确');
          }
          
          // 验证任务结构
          const isValid = importedTasks.every(task => 
            task.id && task.content && task.priority && typeof task.completed === 'boolean'
          );
          
          if (!isValid) {
            throw new Error('任务数据结构不正确');
          }
          
          // 合并数据（避免ID重复）
          const existingIds = new Set(this.tasks.map(t => t.id));
          const newTasks = importedTasks.filter(t => !existingIds.has(t.id));
          
          if (newTasks.length === 0) {
            this.showNotification('没有新的任务数据可以导入', 'warning');
            return;
          }
          
          this.tasks = [...this.tasks, ...newTasks];
          this.saveData();
          this.render();
          
          this.showNotification(`成功导入 ${newTasks.length} 个任务`, 'success');
          
        } catch (error) {
          console.error('导入数据失败:', error);
          this.showNotification('导入失败：' + error.message, 'error');
        }
      };
      
      reader.readAsText(file);
    });
    
    input.click();
  }

  /**
   * 渲染任务列表
   */
  render() {
    const taskList = document.getElementById('taskList');
    const emptyState = document.getElementById('emptyState');
    const taskCount = document.getElementById('taskCount');
    
    if (!taskList) return;
    
    // 根据过滤器筛选任务
    let filteredTasks = [...this.tasks];
    
    switch (this.currentFilter) {
      case 'active':
        filteredTasks = filteredTasks.filter(t => !t.completed);
        break;
      case 'completed':
        filteredTasks = filteredTasks.filter(t => t.completed);
        break;
      case 'high':
        filteredTasks = filteredTasks.filter(t => t.priority === 'high');
        break;
    }
    
    // 更新任务数量显示
    if (taskCount) {
      taskCount.textContent = `共 ${filteredTasks.length} 个任务`;
    }
    
    // 清空任务列表
    taskList.innerHTML = '';
    
    // 显示/隐藏空状态
    if (filteredTasks.length === 0) {
      if (emptyState) {
        emptyState.style.display = 'block';
      }
      return;
    } else {
      if (emptyState) {
        emptyState.style.display = 'none';
      }
    }
    
    // 渲染任务项
    filteredTasks.forEach(task => {
      const taskElement = this.createTaskElement(task);
      taskList.appendChild(taskElement);
    });
    
    // 更新统计信息
    this.updateStats();
  }

  /**
   * 创建任务元素
   */
  createTaskElement(task) {
    const div = document.createElement('div');
    div.className = `task-item ${task.completed ? 'completed' : ''}`;
    div.dataset.id = task.id;
    div.dataset.completed = task.completed.toString();
    
    // 格式化日期
    const date = new Date(task.createdAt);
    const formattedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    
    // 优先级中文显示
    const priorityText = {
      'low': '低',
      'medium': '中',
      'high': '高'
    };
    
    div.innerHTML = `
      <div class="task-checkbox ${task.completed ? 'checked' : ''}" data-completed="${task.completed}"></div>
      <div class="task-content">${this.escapeHtml(task.content)}</div>
      <div class="task-priority priority-${task.priority}">${priorityText[task.priority]}</div>
      <div class="task-date">${formattedDate}</div>
      <div class="task-actions">
        <button class="task-action-btn edit" title="编辑">✏️</button>
        <button class="task-action-btn delete" title="删除">🗑️</button>
      </div>
    `;
    
    return div;
  }

  /**
   * 更新统计信息
   */
  updateStats() {
    const totalTasks = document.getElementById('totalTasks');
    const completedTasks = document.getElementById('completedTasks');
    const activeTasks = document.getElementById('activeTasks');
    const highPriorityTasks = document.getElementById('highPriorityTasks');
    
    const total = this.tasks.length;
    const completed = this.tasks.filter(t => t.completed).length;
    const active = total - completed;
    const highPriority = this.tasks.filter(t => t.priority === 'high').length;
    
    if (totalTasks) {
      totalTasks.textContent = total;
      totalTasks.classList.add('stat-number');
    }
    if (completedTasks) {
      completedTasks.textContent = completed;
      completedTasks.classList.add('stat-number');
    }
    if (activeTasks) {
      activeTasks.textContent = active;
      activeTasks.classList.add('stat-number');
    }
    if (highPriorityTasks) {
      highPriorityTasks.textContent = highPriority;
      highPriorityTasks.classList.add('stat-number');
    }
  }

  /**
   * 保存数据到localStorage
   */
  saveData() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.tasks));
      
      // 尝试使用Electron IPC保存到文件（如果可用）
      if (window.electronAPI && window.electronAPI.saveData) {
        window.electronAPI.saveData(this.tasks).catch(err => {
          console.warn('使用IPC保存失败，使用localStorage:', err);
        });
      }
    } catch (error) {
      console.error('保存数据失败:', error);
      this.showNotification('数据保存失败', 'error');
    }
  }

  /**
   * 从localStorage加载数据
   */
  loadData() {
    try {
      // 先尝试从localStorage加载
      const savedData = localStorage.getItem(this.storageKey);
      if (savedData) {
        this.tasks = JSON.parse(savedData);
      }
      
      // 如果Electron IPC可用，尝试从文件加载
      if (window.electronAPI && window.electronAPI.loadData) {
        window.electronAPI.loadData().then(result => {
          if (result.success && result.data && result.data.length > 0) {
            // 合并数据，文件数据优先
            this.tasks = result.data;
            this.saveData(); // 同步到localStorage
            this.render();
          }
        }).catch(err => {
          console.warn('使用IPC加载失败，使用localStorage:', err);
        });
      }
    } catch (error) {
      console.error('加载数据失败:', error);
      this.tasks = [];
    }
  }

  /**
   * 显示通知消息
   */
  showNotification(message, type = 'info') {
    // 移除现有通知
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
      document.body.removeChild(existingNotification);
    }
    
    // 创建新通知
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // 3秒后自动移除
    setTimeout(() => {
      if (document.body.contains(notification)) {
        document.body.removeChild(notification);
      }
    }, 3000);
  }

  /**
   * HTML转义
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// 当DOM加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
  window.todoApp = new TodoApp();
});