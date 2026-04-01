import { todoStore } from './store/todoStore.js'
import { TodoList } from './ui/todoList.js'
import { Dialog } from './ui/dialog.js'
import { TaskDetailPanel } from './ui/taskDetailPanel.js'
import { SettingsPanel } from './ui/settingsPanel.js'
import { ScreenManager } from './ui/screenManager.js'
import { showNotification } from './utils/notify.js'
import { applyTheme, getThemePreference, setThemePreference } from './utils/theme.js'

class TodoApp {
  constructor() {
    this.store = todoStore
    this.currentFilter = 'all'
    this.screenManager = new ScreenManager()
    this.todoList = new TodoList()
    this.dialog = new Dialog({
      store: this.store,
      onRender: () => this.render()
    })
    this.settingsPanel = new SettingsPanel({
      screenManager: this.screenManager,
      dialog: this.dialog
    })
    this.taskDetailPanel = new TaskDetailPanel({
      store: this.store,
      screenManager: this.screenManager,
      onRender: () => this.render()
    })
  }

  async init() {
    this.themeMode = getThemePreference()
    applyTheme(this.themeMode)
    await this.initPinState()
    await this.store.loadData()

    this.bindDragEvents()
    this.bindWindowControls()
    this.bindThemeControl()
    this.bindEvents()
    this.render()

    document.body.classList.add('loaded')
    this.hideLoadingMask()
    showNotification('应用已就绪，开始添加任务吧。', 'success')
  }

  bindThemeControl() {
    const select = document.getElementById('themeSelect')
    if (!select) return

    select.value = this.themeMode
    select.addEventListener('change', () => {
      const mode = select.value
      if (mode !== 'light' && mode !== 'dark' && mode !== 'system') return

      this.themeMode = mode
      setThemePreference(mode)
      applyTheme(mode)
    })
  }

  hideLoadingMask() {
    const mask = document.getElementById('loadingMask')
    if (!mask) return

    mask.style.opacity = '0'
    setTimeout(() => {
      mask.parentNode?.removeChild(mask)
    }, 300)
  }

  async initPinState() {
    const pinBtn = document.getElementById('pinBtn')
    if (!pinBtn || !window.electronAPI?.isAlwaysOnTop) return

    try {
      const isPinned = await window.electronAPI.isAlwaysOnTop()
      this.updatePinButton(pinBtn, isPinned)
    } catch (error) {
      console.warn('获取置顶状态失败:', error)
    }
  }

  updatePinButton(button, isPinned) {
    if (!button) return

    button.classList.toggle('active', isPinned)

    if (isPinned) {
      button.innerHTML = `
        <svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2">
          <path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4.76z"/>
        </svg>
      `
    } else {
      button.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4.76z"/>
        </svg>
      `
    }

    button.title = isPinned ? '已置顶，点击取消' : '未置顶，点击置顶'
    button.style.transition = 'all 0.3s ease'
    button.style.transform = 'scale(1.1)'
    setTimeout(() => {
      button.style.transform = 'scale(1)'
    }, 300)
  }

  bindWindowControls() {
    const pinBtn = document.getElementById('pinBtn')
    if (pinBtn) {
      pinBtn.addEventListener('click', event => {
        event.preventDefault()
        event.stopPropagation()

        pinBtn.style.transform = 'scale(0.9)'
        pinBtn.style.boxShadow = '0 0 18px rgba(142, 45, 226, 0.55)'
        setTimeout(() => {
          pinBtn.style.transform = ''
          pinBtn.style.boxShadow = ''
        }, 300)

        if (window.electronAPI?.toggleAlwaysOnTop) {
          showNotification('正在切换置顶状态...', 'info')
          window.electronAPI
            .toggleAlwaysOnTop()
            .then(isPinned => {
              this.updatePinButton(pinBtn, isPinned)
              showNotification(isPinned ? '窗口已置顶' : '已取消置顶', 'success')
              pinBtn.style.border = `2px solid ${isPinned ? '#8E2DE2' : '#EF4444'}`
              setTimeout(() => {
                pinBtn.style.border = ''
              }, 1000)
            })
            .catch(error => {
              console.error('切换置顶状态失败:', error)
              showNotification('切换置顶状态失败', 'error')
            })
          return
        }

        const isActive = pinBtn.classList.contains('active')
        pinBtn.classList.toggle('active')
        pinBtn.title = isActive ? '未置顶，点击置顶' : '已置顶，点击取消'
        showNotification(isActive ? '模拟取消置顶' : '模拟窗口置顶', 'success')
      })
    }

    const closeBtn = document.getElementById('closeBtn')
    if (closeBtn) {
      closeBtn.addEventListener('click', event => {
        event.preventDefault()
        event.stopPropagation()

        closeBtn.style.transform = 'scale(0.9)'
        closeBtn.style.boxShadow = '0 0 20px rgba(239, 68, 68, 0.8)'
        setTimeout(() => {
          closeBtn.style.transform = ''
          closeBtn.style.boxShadow = ''
        }, 300)

        if (window.electronAPI?.hideWindow) {
          showNotification('正在隐藏窗口到托盘...', 'info')
          window.electronAPI.hideWindow()
          closeBtn.style.border = '2px solid #EF4444'
          setTimeout(() => {
            closeBtn.style.border = ''
          }, 1000)
          return
        }

        showNotification('模拟隐藏窗口', 'success')
      })
    }
  }

  bindDragEvents() {
    const dragTarget = document.querySelector('.app-titlebar')
    if (!dragTarget || !window.electronAPI?.getWindowBounds || !window.electronAPI?.moveWindow) {
      return
    }

    let isDragging = false
    let startX = 0
    let startY = 0
    let startPosX = 0
    let startPosY = 0

    const onMouseMove = event => {
      if (!isDragging) return

      const deltaX = event.screenX - startX
      const deltaY = event.screenY - startY
      window.electronAPI.moveWindow({ x: startPosX + deltaX, y: startPosY + deltaY })
    }

    const onMouseUp = () => {
      isDragging = false
      document.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseup', onMouseUp)
    }

    dragTarget.addEventListener('mousedown', async event => {
      if (event.target.closest('button, input, select, a')) return

      const bounds = await window.electronAPI.getWindowBounds()
      if (!bounds) return

      event.preventDefault()
      isDragging = true
      startX = event.screenX
      startY = event.screenY
      startPosX = bounds.x
      startPosY = bounds.y

      document.addEventListener('mousemove', onMouseMove)
      document.addEventListener('mouseup', onMouseUp)
    })
  }

  bindEvents() {
    document.getElementById('addTaskBtn')?.addEventListener('click', () => {
      this.taskDetailPanel.openForNewTask()
    })

    document.querySelectorAll('.filter-btn').forEach(button => {
      button.addEventListener('click', () => this.setFilter(button.dataset.filter))
    })

    document.getElementById('settingsBtn')?.addEventListener('click', () => this.settingsPanel.open())

    document.addEventListener('keydown', event => {
      if (event.ctrlKey && event.key === 'Enter') {
        this.taskDetailPanel.openForNewTask()
      }
    })
  }

  toggleTask(taskId) {
    const task = this.store.toggleTask(taskId)
    if (!task) return

    this.store.saveData()
    this.render()
    showNotification(task.completed ? '任务已标记为完成' : '任务已恢复为未完成', 'success')
  }

  editTask(taskId) {
    this.taskDetailPanel.open(taskId)
  }

  deleteTask(taskId) {
    this.dialog.deleteTask(taskId)
  }

  setFilter(filter) {
    this.currentFilter = filter
    document.querySelectorAll('.filter-btn').forEach(button => {
      button.classList.toggle('active', button.dataset.filter === filter)
    })
    this.render()
  }

  render() {
    this.todoList.render(this.store.getFilteredTasks(this.currentFilter), {
      onToggle: taskId => this.toggleTask(taskId),
      onEdit: taskId => this.editTask(taskId),
      onDelete: taskId => this.deleteTask(taskId)
    })
    this.updateStats()
  }

  updateStats() {
    const stats = this.store.getStats()
    const mappings = {
      totalTasks: stats.total,
      completedTasks: stats.completed,
      activeTasks: stats.active,
      highPriorityTasks: stats.highPriority
    }

    Object.entries(mappings).forEach(([id, value]) => {
      const element = document.getElementById(id)
      if (element) {
        element.textContent = String(value)
      }
    })
  }
}

window.addEventListener('load', async () => {
  const app = new TodoApp()
  window.todoApp = app

  try {
    await app.init()
  } catch (error) {
    console.error('TodoApp 初始化失败:', error)
    showNotification('应用初始化失败，请检查控制台日志。', 'error')
  }
})
