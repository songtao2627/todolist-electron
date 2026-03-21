import { escapeHtml } from '../utils/helpers.js';
import { showNotification } from '../utils/notify.js';

export class Dialog {
  constructor(options = {}) {
    this.store = options.store;
    this.onRender = options.onRender;
  }

  editTask(taskId) {
    const task = this.store.tasks.find((item) => item.id === taskId);
    if (!task) return;

    const dialog = document.createElement('div');
    dialog.className = 'dialog-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/50';
    dialog.innerHTML = `
      <div class="dialog-content w-96 max-w-full rounded-2xl p-6 shadow-2xl">
        <h3 class="mb-4 text-lg font-semibold text-slate-800">编辑任务</h3>
        <div class="space-y-4">
          <div>
            <label class="mb-2 block text-sm font-medium text-slate-600">任务内容</label>
            <input id="editTaskInput" type="text" value="${escapeHtml(task.content)}" class="glass-input w-full">
          </div>
          <div>
            <label class="mb-2 block text-sm font-medium text-slate-600">优先级</label>
            <select id="editTaskPriority" class="glass-select w-full">
              <option value="low" ${task.priority === 'low' ? 'selected' : ''}>低优先级</option>
              <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>中优先级</option>
              <option value="high" ${task.priority === 'high' ? 'selected' : ''}>高优先级</option>
            </select>
          </div>
        </div>
        <div class="mt-6 flex justify-end gap-3">
          <button id="cancelEditBtn" class="btn btn-ghost">取消</button>
          <button id="saveEditBtn" class="btn btn-primary">保存</button>
        </div>
      </div>
    `;

    document.body.appendChild(dialog);
    this.disablePassthrough();

    const closeDialog = () => {
      dialog.remove();
      this.enablePassthrough();
    };

    const input = dialog.querySelector('#editTaskInput');
    dialog.querySelector('#cancelEditBtn')?.addEventListener('click', closeDialog);
    dialog.querySelector('#saveEditBtn')?.addEventListener('click', () => {
      const newContent = input.value.trim();
      const newPriority = dialog.querySelector('#editTaskPriority')?.value ?? 'medium';

      if (!newContent) {
        showNotification('任务内容不能为空', 'warning');
        input.focus();
        return;
      }

      this.store.updateTask(taskId, { content: newContent, priority: newPriority });
      this.store.saveData();
      this.onRender?.();
      closeDialog();
      showNotification('任务更新成功', 'success');
    });

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        closeDialog();
      }
    });

    setTimeout(() => {
      input.focus();
      input.select();
    }, 0);
  }

  deleteTask(taskId) {
    const dialog = document.createElement('div');
    dialog.className = 'dialog-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/50';
    dialog.innerHTML = `
      <div class="dialog-content w-80 max-w-full rounded-2xl p-6 shadow-2xl">
        <div class="text-center">
          <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
            <svg class="h-8 w-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
            </svg>
          </div>
          <h3 class="mb-2 text-lg font-semibold text-slate-800">确认删除</h3>
          <p class="mb-6 text-slate-600">确定要删除这个任务吗？此操作无法撤销。</p>
          <div class="flex justify-center gap-3">
            <button id="cancelDeleteBtn" class="btn btn-secondary">取消</button>
            <button id="confirmDeleteBtn" class="btn" style="background:#ef4444;color:white;">删除</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(dialog);
    this.disablePassthrough();

    const closeDialog = () => {
      dialog.remove();
      this.enablePassthrough();
    };

    dialog.querySelector('#cancelDeleteBtn')?.addEventListener('click', closeDialog);
    dialog.querySelector('#confirmDeleteBtn')?.addEventListener('click', () => {
      this.store.deleteTask(taskId);
      this.store.saveData();
      this.onRender?.();
      closeDialog();
      showNotification('任务已删除', 'success');
    });

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        closeDialog();
      }
    });
  }

  clearCompleted() {
    const completedCount = this.store.tasks.filter((task) => task.completed).length;
    if (completedCount === 0) {
      showNotification('没有已完成的任务', 'warning');
      return;
    }

    const dialog = document.createElement('div');
    dialog.className = 'dialog-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/50';
    dialog.innerHTML = `
      <div class="dialog-content w-80 max-w-full rounded-2xl p-6 shadow-2xl">
        <div class="text-center">
          <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-orange-100">
            <svg class="h-8 w-8 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"></path>
            </svg>
          </div>
          <h3 class="mb-2 text-lg font-semibold text-slate-800">清除已完成任务</h3>
          <p class="mb-6 text-slate-600">确定要清除 ${completedCount} 个已完成任务吗？</p>
          <div class="flex justify-center gap-3">
            <button id="cancelClearBtn" class="btn btn-secondary">取消</button>
            <button id="confirmClearBtn" class="btn btn-primary">确认清除</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(dialog);
    this.disablePassthrough();

    const closeDialog = () => {
      dialog.remove();
      this.enablePassthrough();
    };

    dialog.querySelector('#cancelClearBtn')?.addEventListener('click', closeDialog);
    dialog.querySelector('#confirmClearBtn')?.addEventListener('click', () => {
      const clearedCount = this.store.clearCompleted();
      this.store.saveData();
      this.onRender?.();
      closeDialog();
      showNotification(`已清除 ${clearedCount} 个已完成任务`, 'success');
    });

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        closeDialog();
      }
    });
  }

  disablePassthrough() {
    if (window.electronAPI?.setIgnoreMouseEvents) {
      window.electronAPI.setIgnoreMouseEvents(true);
    }
  }

  enablePassthrough() {
    if (window.electronAPI?.setIgnoreMouseEvents) {
      window.electronAPI.setIgnoreMouseEvents(false);
    }
  }
}
