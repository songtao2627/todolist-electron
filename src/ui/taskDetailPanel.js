import { formatDate } from '../utils/helpers.js'
import { showNotification } from '../utils/notify.js'
import { ScreenManager } from './screenManager.js'

export class TaskDetailPanel {
  constructor(options = {}) {
    this.store = options.store
    this.onRender = options.onRender
    this.panel = document.getElementById('taskDetailPanel')
    this.screenManager = options.screenManager ?? new ScreenManager()
    this.currentTaskId = null

    this.initElements()
    this.bindEvents()
  }

  initElements() {
    this.closeBtn = document.getElementById('closeDetailBtn')
    this.form = document.getElementById('detailForm')
    this.contentInput = document.getElementById('detailContent')
    this.prioritySelect = document.getElementById('detailPriority')
    this.completedCheckbox = document.getElementById('detailCompleted')
    this.createdAtEl = document.getElementById('detailCreatedAt')
    this.updatedAtEl = document.getElementById('detailUpdatedAt')
    this.deleteBtn = document.getElementById('detailDeleteBtn')
  }

  bindEvents() {
    // 关闭按钮
    this.closeBtn?.addEventListener('click', () => this.close())

    // 表单提交
    this.form?.addEventListener('submit', event => {
      event.preventDefault()
      this.saveChanges()
    })

    // 删除按钮
    this.deleteBtn?.addEventListener('click', () => this.deleteTask())

    // 点击面板外部关闭（需排除会打开面板的控件，否则同一 click 会先 open 再被此处 close，动画会卡在中间）
    document.addEventListener('click', event => {
      if (!this.isOpen()) return
      if (this.panel.contains(event.target)) return
      if (event.target.closest('.app-titlebar')) return
      if (event.target.closest('.task-item')) return
      if (event.target.closest('#addTaskBtn, .btn-add-task')) return
      this.close()
    })

    // ESC键关闭
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && this.isOpen()) {
        this.close()
      }
    })
  }

  open(taskId) {
    const task = this.store.tasks.find(item => item.id === taskId)
    if (!task) {
      showNotification('任务不存在', 'error')
      return
    }

    this.currentTaskId = taskId
    this.fillTaskData(task)
    this.showPanel()
  }

  openForNewTask() {
    this.currentTaskId = null
    this.clearForm()
    this.showPanel()
    // 聚焦到内容输入框
    setTimeout(() => {
      this.contentInput?.focus()
    }, 300)
  }

  clearForm() {
    if (this.contentInput) {
      this.contentInput.value = ''
    }

    if (this.prioritySelect) {
      this.prioritySelect.value = 'medium'
    }

    if (this.completedCheckbox) {
      this.completedCheckbox.checked = false
    }

    if (this.createdAtEl) {
      this.createdAtEl.textContent = '-'
    }

    if (this.updatedAtEl) {
      this.updatedAtEl.textContent = '-'
    }

    this.setDetailTitle('新建任务')
  }

  fillTaskData(task) {
    if (this.contentInput) {
      this.contentInput.value = task.content
    }

    if (this.prioritySelect) {
      this.prioritySelect.value = task.priority
    }

    if (this.completedCheckbox) {
      this.completedCheckbox.checked = task.completed
    }

    if (this.createdAtEl) {
      this.createdAtEl.textContent = formatDate(task.createdAt)
    }

    if (this.updatedAtEl) {
      this.updatedAtEl.textContent = task.updatedAt
        ? formatDate(task.updatedAt)
        : formatDate(task.createdAt)
    }

    this.setDetailTitle('编辑任务')
  }

  setDetailTitle(text) {
    const titleEl = document.getElementById('detailTitleBar')
    if (titleEl) {
      titleEl.textContent = text
    }
  }

  showPanel() {
    if (this.panel) {
      this.screenManager.open(this.panel)
    }
  }

  close() {
    if (this.panel) {
      this.screenManager.close(this.panel)
    }
    this.currentTaskId = null
  }

  isOpen() {
    return this.panel?.classList.contains('open') ?? false
  }

  saveChanges() {
    const newContent = this.contentInput?.value.trim()
    const newPriority = this.prioritySelect?.value ?? 'medium'
    const newCompleted = this.completedCheckbox?.checked ?? false

    if (!newContent) {
      showNotification('任务内容不能为空', 'warning')
      this.contentInput?.focus()
      return
    }

    if (this.currentTaskId) {
      // 更新现有任务
      this.store.updateTask(this.currentTaskId, {
        content: newContent,
        priority: newPriority,
        completed: newCompleted
      })
      showNotification('任务更新成功', 'success')
    } else {
      // 创建新任务
      this.store.addTask(newContent, newPriority)
      showNotification('任务添加成功', 'success')
    }

    this.store.saveData()
    this.onRender?.()
    this.close()
  }

  deleteTask() {
    if (!this.currentTaskId) return

    // 这里可以调用现有的删除确认对话框
    // 或者直接删除
    this.store.deleteTask(this.currentTaskId)
    this.store.saveData()
    this.onRender?.()
    this.close()
    showNotification('任务已删除', 'success')
  }
}

export default TaskDetailPanel
