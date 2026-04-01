import { escapeHtml } from '../utils/helpers.js'
import { showNotification } from '../utils/notify.js'

export class Dialog {
  constructor(options = {}) {
    this.store = options.store
    this.onRender = options.onRender
  }

  /**
   * 创建并显示对话框的通用方法
   * @param {Object} options - 对话框配置选项
   * @param {string} options.width - 对话框宽度类名
   * @param {string} options.content - 对话框内容HTML
   * @param {Function} options.onConfirm - 确认按钮回调
   * @param {string} options.confirmText - 确认按钮文本
   * @param {string} options.confirmClass - 确认按钮样式类
   * @param {boolean} options.showCancel - 是否显示取消按钮
   */
  showDialog(options) {
    const {
      width = 'dialog-content',
      content,
      onConfirm,
      confirmText = '确认',
      confirmClass = 'btn btn-primary',
      showCancel = true
    } = options

    const dialog = document.createElement('div')
    dialog.className = 'dialog-overlay'
    dialog.innerHTML = `
      <div class="${width}">
        ${content}
        <div class="dialog-buttons">
          ${showCancel ? '<button id="cancelBtn" class="btn btn-secondary">取消</button>' : ''}
          <button id="confirmBtn" class="${confirmClass}">${confirmText}</button>
        </div>
      </div>
    `

    document.body.appendChild(dialog)
    this.disablePassthrough()

    const closeDialog = () => {
      dialog.remove()
      this.enablePassthrough()
    }

    if (showCancel) {
      dialog.querySelector('#cancelBtn')?.addEventListener('click', closeDialog)
    }

    dialog.querySelector('#confirmBtn')?.addEventListener('click', () => {
      onConfirm?.(closeDialog)
    })

    dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        closeDialog()
      }
    })

    return { dialog, closeDialog }
  }

  editTask(taskId) {
    const task = this.store.tasks.find(item => item.id === taskId)
    if (!task) return

    const content = `
      <h3 class="dialog-title">编辑任务</h3>
      <div class="dialog-form">
        <div class="form-group">
          <label class="form-label">任务内容</label>
          <input id="editTaskInput" type="text" value="${escapeHtml(task.content)}" class="glass-input">
        </div>
        <div class="form-group">
          <label class="form-label">优先级</label>
          <select id="editTaskPriority" class="glass-select">
            <option value="low" ${task.priority === 'low' ? 'selected' : ''}>低优先级</option>
            <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>中优先级</option>
            <option value="high" ${task.priority === 'high' ? 'selected' : ''}>高优先级</option>
          </select>
        </div>
      </div>
    `

    const { dialog } = this.showDialog({
      width: 'dialog-content dialog-content-wide',
      content,
      confirmText: '保存',
      confirmClass: 'btn btn-primary',
      onConfirm: close => {
        const input = dialog.querySelector('#editTaskInput')
        const newContent = input.value.trim()
        const newPriority = dialog.querySelector('#editTaskPriority')?.value ?? 'medium'

        if (!newContent) {
          showNotification('任务内容不能为空', 'warning')
          input.focus()
          return
        }

        this.store.updateTask(taskId, { content: newContent, priority: newPriority })
        this.store.saveData()
        this.onRender?.()
        close()
        showNotification('任务更新成功', 'success')
      }
    })

    setTimeout(() => {
      const input = dialog.querySelector('#editTaskInput')
      if (input) {
        input.focus()
        input.select()
      }
    }, 0)
  }

  deleteTask(taskId) {
    const content = `
      <div class="text-center">
        <div class="dialog-icon-container red">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
          </svg>
        </div>
        <h3 class="dialog-message">确认删除</h3>
        <p class="dialog-description">确定要删除这个任务吗？此操作无法撤销。</p>
      </div>
    `

    this.showDialog({
      content,
      confirmText: '删除',
      confirmClass: 'btn btn-danger',
      onConfirm: close => {
        this.store.deleteTask(taskId)
        this.store.saveData()
        this.onRender?.()
        close()
        showNotification('任务已删除', 'success')
      }
    })
  }

  clearCompleted() {
    const completedCount = this.store.tasks.filter(task => task.completed).length
    if (completedCount === 0) {
      showNotification('没有已完成的任务', 'warning')
      return
    }

    const content = `
      <div class="text-center">
        <div class="dialog-icon-container orange">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"></path>
          </svg>
        </div>
        <h3 class="dialog-message">清除已完成任务</h3>
        <p class="dialog-description">确定要清除 ${completedCount} 个已完成任务吗？</p>
      </div>
    `

    this.showDialog({
      content,
      confirmText: '确认清除',
      confirmClass: 'btn btn-primary',
      onConfirm: close => {
        const clearedCount = this.store.clearCompleted()
        this.store.saveData()
        this.onRender?.()
        close()
        showNotification(`已清除 ${clearedCount} 个已完成任务`, 'success')
      }
    })
  }

  disablePassthrough() {
    if (window.electronAPI?.setIgnoreMouseEvents) {
      window.electronAPI.setIgnoreMouseEvents(false)
    }
  }

  enablePassthrough() {
    // 当前应用默认不启用鼠标穿透，这里保留为空，避免关闭弹框后把窗口错误切回穿透状态。
  }
}
