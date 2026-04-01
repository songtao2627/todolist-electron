const DATA_SCHEMA_VERSION = 1

export class TodoStore {
  constructor() {
    this.tasks = []
    this.storageKey = 'todolist-data'
  }

  createDataEnvelope(tasks = this.tasks) {
    return {
      version: DATA_SCHEMA_VERSION,
      tasks: this.normalizeTasks(tasks)
    }
  }

  upgradeDataEnvelopeV1(rawData) {
    if (Array.isArray(rawData)) {
      return {
        version: 1,
        tasks: rawData
      }
    }

    if (!rawData || typeof rawData !== 'object') {
      return this.createDataEnvelope([])
    }

    if (Array.isArray(rawData.tasks)) {
      return {
        version: 1,
        tasks: rawData.tasks
      }
    }

    return this.createDataEnvelope([])
  }

  migrateDataEnvelope(rawData) {
    if (Array.isArray(rawData)) {
      return this.upgradeDataEnvelopeV1(rawData)
    }

    if (!rawData || typeof rawData !== 'object') {
      return this.createDataEnvelope([])
    }

    const startVersion =
      Number.isInteger(rawData.version) && rawData.version > 0 ? rawData.version : 0

    let currentData = rawData
    let currentVersion = startVersion

    while (currentVersion < DATA_SCHEMA_VERSION) {
      switch (currentVersion + 1) {
        case 1:
          currentData = this.upgradeDataEnvelopeV1(currentData)
          currentVersion = 1
          break
        default:
          return this.createDataEnvelope([])
      }
    }

    return currentData
  }

  normalizeTask(task) {
    if (!task || typeof task !== 'object') return null
    if (typeof task.id !== 'string' || typeof task.content !== 'string') return null

    const priority =
      task.priority === 'low' || task.priority === 'medium' || task.priority === 'high'
        ? task.priority
        : 'medium'
    const createdAt =
      typeof task.createdAt === 'string' && task.createdAt.trim() ? task.createdAt : new Date().toISOString()
    const updatedAt =
      typeof task.updatedAt === 'string' && task.updatedAt.trim() ? task.updatedAt : createdAt

    return {
      id: task.id,
      content: task.content,
      priority,
      completed: Boolean(task.completed),
      createdAt,
      updatedAt
    }
  }

  normalizeTasks(tasks) {
    if (!Array.isArray(tasks)) return []
    return tasks.map(task => this.normalizeTask(task)).filter(Boolean)
  }

  createTaskFingerprint(task) {
    const content = typeof task.content === 'string' ? task.content.trim() : ''
    const priority = typeof task.priority === 'string' ? task.priority : 'medium'
    const createdAt = typeof task.createdAt === 'string' ? task.createdAt : ''
    return [content, priority, createdAt].join('::')
  }

  dedupeTasks(tasks, existingTasks = []) {
    const uniqueTasks = []
    const seenIds = new Set(existingTasks.map(task => task.id))
    const seenFingerprints = new Set(existingTasks.map(task => this.createTaskFingerprint(task)))

    for (const task of this.normalizeTasks(tasks)) {
      const fingerprint = this.createTaskFingerprint(task)
      if (seenIds.has(task.id) || seenFingerprints.has(fingerprint)) {
        continue
      }

      seenIds.add(task.id)
      seenFingerprints.add(fingerprint)
      uniqueTasks.push(task)
    }

    return uniqueTasks
  }

  summarizeImport(tasks, existingTasks = []) {
    const normalizedTasks = this.normalizeTasks(tasks)
    const uniqueTasks = []
    const seenIds = new Set(existingTasks.map(task => task.id))
    const seenFingerprints = new Set(existingTasks.map(task => this.createTaskFingerprint(task)))
    let skippedCount = 0

    for (const task of normalizedTasks) {
      const fingerprint = this.createTaskFingerprint(task)
      if (seenIds.has(task.id) || seenFingerprints.has(fingerprint)) {
        skippedCount += 1
        continue
      }

      seenIds.add(task.id)
      seenFingerprints.add(fingerprint)
      uniqueTasks.push(task)
    }

    return {
      tasks: uniqueTasks,
      importedCount: uniqueTasks.length,
      skippedCount,
      totalCount: normalizedTasks.length
    }
  }

  extractTasks(rawData) {
    const migratedData = this.migrateDataEnvelope(rawData)
    return this.normalizeTasks(migratedData.tasks)
  }

  addTask(content, priority = 'medium') {
    const now = new Date().toISOString()
    const task = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      content,
      priority,
      completed: false,
      createdAt: now,
      updatedAt: now
    }

    this.tasks.unshift(task)
    return task
  }

  toggleTask(taskId) {
    const task = this.tasks.find(item => item.id === taskId)
    if (!task) return null

    task.completed = !task.completed
    task.updatedAt = new Date().toISOString()
    return task
  }

  updateTask(taskId, updates) {
    const task = this.tasks.find(item => item.id === taskId)
    if (!task) return null

    Object.assign(task, updates, { updatedAt: new Date().toISOString() })
    return task
  }

  deleteTask(taskId) {
    const index = this.tasks.findIndex(item => item.id === taskId)
    if (index === -1) return false

    this.tasks.splice(index, 1)
    return true
  }

  clearCompleted() {
    const before = this.tasks.length
    this.tasks = this.tasks.filter(task => !task.completed)
    return before - this.tasks.length
  }

  getFilteredTasks(filter = 'all') {
    switch (filter) {
      case 'active':
        return this.tasks.filter(task => !task.completed)
      case 'completed':
        return this.tasks.filter(task => task.completed)
      case 'high':
        return this.tasks.filter(task => task.priority === 'high')
      default:
        return [...this.tasks]
    }
  }

  getStats() {
    const total = this.tasks.length
    const completed = this.tasks.filter(task => task.completed).length
    const active = total - completed
    const highPriority = this.tasks.filter(task => task.priority === 'high').length

    return { total, completed, active, highPriority }
  }

  syncToLocalStorage() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.createDataEnvelope()))
  }

  saveData() {
    try {
      const envelope = this.createDataEnvelope()
      this.tasks = envelope.tasks
      localStorage.setItem(this.storageKey, JSON.stringify(envelope))

      if (window.electronAPI?.saveData) {
        window.electronAPI.saveData(envelope).catch(error => {
          console.warn('写入 Electron 数据文件失败，已回退到 localStorage:', error)
        })
      }

      return true
    } catch (error) {
      console.error('保存数据失败:', error)
      return false
    }
  }

  async loadData() {
    let localTasks = []

    try {
      const localData = localStorage.getItem(this.storageKey)
      if (localData) {
        localTasks = this.extractTasks(JSON.parse(localData))
        this.tasks = localTasks
      }
    } catch (error) {
      console.warn('读取 localStorage 失败，已忽略本地缓存:', error)
    }

    try {
      if (window.electronAPI?.loadData) {
        const result = await window.electronAPI.loadData()
        if (result.success) {
          const fileTasks = this.extractTasks(result.data)
          this.tasks = fileTasks
          this.syncToLocalStorage()
          return true
        }
      }

      this.tasks = localTasks
      return true
    } catch (error) {
      console.error('加载数据失败:', error)
      this.tasks = localTasks
      return localTasks.length > 0
    }
  }

  exportToJson() {
    return JSON.stringify(this.tasks, null, 2)
  }

  importFromJson(jsonString) {
    try {
      const importedTasks = this.extractTasks(JSON.parse(jsonString))
      if (importedTasks.length === 0) {
        throw new Error('导入文件中没有有效的任务数据')
      }

      const summary = this.summarizeImport(importedTasks, this.tasks)
      return {
        success: true,
        count: summary.importedCount,
        importedCount: summary.importedCount,
        skippedCount: summary.skippedCount,
        totalCount: summary.totalCount,
        tasks: summary.tasks
      }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  mergeTasks(newTasks) {
    this.tasks = [...this.tasks, ...this.dedupeTasks(newTasks, this.tasks)]
  }
}

export const todoStore = new TodoStore()
