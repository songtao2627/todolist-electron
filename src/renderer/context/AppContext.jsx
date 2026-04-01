import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react'

// ==================== 数据常量 ====================
const DATA_SCHEMA_VERSION = 1
const STORAGE_KEY = 'todolist-data'

// ==================== 初始状态 ====================
const initialState = {
  tasks: [],
  currentFilter: 'all',
  theme: 'system',
  isDetailPanelOpen: false,
  currentTaskId: null,
  isSettingsOpen: false,
  isLoading: false,
  notification: null,
  importSummary: null
}

// ==================== 数据规范化工具 ====================
const dataUtils = {
  normalizeTask(task) {
    if (!task || typeof task !== 'object') return null
    if (typeof task.id !== 'string' || typeof task.content !== 'string') return null

    const priority =
      task.priority === 'low' || task.priority === 'medium' || task.priority === 'high'
        ? task.priority
        : 'medium'
    const createdAt =
      typeof task.createdAt === 'string' && task.createdAt.trim()
        ? task.createdAt
        : new Date().toISOString()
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
  },

  normalizeTasks(tasks) {
    if (!Array.isArray(tasks)) return []
    return tasks.map(task => this.normalizeTask(task)).filter(Boolean)
  },

  createDataEnvelope(tasks) {
    return {
      version: DATA_SCHEMA_VERSION,
      tasks: this.normalizeTasks(tasks)
    }
  },

  upgradeDataEnvelopeV1(rawData) {
    if (Array.isArray(rawData)) {
      return { version: 1, tasks: rawData }
    }
    if (!rawData || typeof rawData !== 'object') {
      return this.createDataEnvelope([])
    }
    if (Array.isArray(rawData.tasks)) {
      return { version: 1, tasks: rawData.tasks }
    }
    return this.createDataEnvelope([])
  },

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
  },

  extractTasks(rawData) {
    const migratedData = this.migrateDataEnvelope(rawData)
    return this.normalizeTasks(migratedData.tasks)
  },

  createTaskFingerprint(task) {
    const content = typeof task.content === 'string' ? task.content.trim() : ''
    const priority = typeof task.priority === 'string' ? task.priority : 'medium'
    const createdAt = typeof task.createdAt === 'string' ? task.createdAt : ''
    return [content, priority, createdAt].join('::')
  },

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
}

// ==================== Reducer ====================
function appReducer(state, action) {
  switch (action.type) {
    // 任务操作
    case 'SET_TASKS':
      return { ...state, tasks: action.payload }

    case 'ADD_TASK': {
      const now = new Date().toISOString()
      const newTask = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        content: action.payload.content,
        priority: action.payload.priority || 'medium',
        completed: false,
        createdAt: now,
        updatedAt: now
      }
      return { ...state, tasks: [newTask, ...state.tasks] }
    }

    case 'UPDATE_TASK': {
      const { id, updates } = action.payload
      return {
        ...state,
        tasks: state.tasks.map(task =>
          task.id === id ? { ...task, ...updates, updatedAt: new Date().toISOString() } : task
        )
      }
    }

    case 'DELETE_TASK':
      return {
        ...state,
        tasks: state.tasks.filter(task => task.id !== action.payload)
      }

    case 'TOGGLE_TASK':
      return {
        ...state,
        tasks: state.tasks.map(task =>
          task.id === action.payload
            ? { ...task, completed: !task.completed, updatedAt: new Date().toISOString() }
            : task
        )
      }

    case 'CLEAR_COMPLETED':
      return {
        ...state,
        tasks: state.tasks.filter(task => !task.completed)
      }

    case 'MERGE_TASKS': {
      const newTasks = dataUtils.dedupeTasks(action.payload, state.tasks)
      return { ...state, tasks: [...state.tasks, ...newTasks] }
    }

    // 筛选操作
    case 'SET_FILTER':
      return { ...state, currentFilter: action.payload }

    // 主题操作
    case 'SET_THEME':
      return { ...state, theme: action.payload }

    // 面板操作
    case 'OPEN_DETAIL_PANEL':
      return { ...state, isDetailPanelOpen: true, currentTaskId: action.payload || null }

    case 'CLOSE_DETAIL_PANEL':
      return { ...state, isDetailPanelOpen: false, currentTaskId: null }

    case 'OPEN_SETTINGS':
      return { ...state, isSettingsOpen: true }

    case 'CLOSE_SETTINGS':
      return { ...state, isSettingsOpen: false }

    // 加载状态
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }

    // 通知
    case 'SET_NOTIFICATION':
      return { ...state, notification: action.payload }

    case 'CLEAR_NOTIFICATION':
      return { ...state, notification: null }

    // 导入摘要
    case 'SET_IMPORT_SUMMARY':
      return { ...state, importSummary: action.payload }

    case 'CLEAR_IMPORT_SUMMARY':
      return { ...state, importSummary: null }

    default:
      return state
  }
}

// ==================== Context ====================
const AppContext = createContext(null)

// ==================== Provider ====================
export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState)

  // ==================== 数据持久化 ====================
  const saveData = useCallback(async tasks => {
    try {
      const envelope = dataUtils.createDataEnvelope(tasks)

      // 保存到 localStorage
      localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope))

      // 保存到 Electron 文件
      if (window.electronAPI?.saveData) {
        await window.electronAPI.saveData(envelope)
      }

      return true
    } catch (error) {
      console.error('保存数据失败:', error)
      return false
    }
  }, [])

  const loadData = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true })

    try {
      let localTasks = []

      // 从 localStorage 读取
      try {
        const localData = localStorage.getItem(STORAGE_KEY)
        if (localData) {
          localTasks = dataUtils.extractTasks(JSON.parse(localData))
          dispatch({ type: 'SET_TASKS', payload: localTasks })
        }
      } catch (error) {
        console.warn('读取 localStorage 失败:', error)
      }

      // 从 Electron 文件读取
      if (window.electronAPI?.loadData) {
        try {
          const result = await window.electronAPI.loadData()
          if (result.success) {
            const fileTasks = dataUtils.extractTasks(result.data)
            dispatch({ type: 'SET_TASKS', payload: fileTasks })
            // 同步到 localStorage
            localStorage.setItem(
              STORAGE_KEY,
              JSON.stringify(dataUtils.createDataEnvelope(fileTasks))
            )
          }
        } catch (error) {
          console.error('从 Electron 加载数据失败:', error)
        }
      }
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }, [])

  // 当 tasks 变化时保存
  useEffect(() => {
    if (!state.isLoading && state.tasks.length >= 0) {
      saveData(state.tasks)
    }
  }, [state.tasks, state.isLoading, saveData])

  // ==================== 初始化 ====================
  useEffect(() => {
    loadData()
  }, [loadData])

  // ==================== 通知工具 ====================
  const showNotification = useCallback((message, type = 'info') => {
    dispatch({ type: 'SET_NOTIFICATION', payload: { message, type } })
    setTimeout(() => {
      dispatch({ type: 'CLEAR_NOTIFICATION' })
    }, 3000)
  }, [])

  // ==================== 导入/导出工具 ====================
  const exportToJson = useCallback(() => {
    return JSON.stringify(state.tasks, null, 2)
  }, [state.tasks])

  const importFromJson = useCallback(
    jsonString => {
      try {
        const importedTasks = dataUtils.extractTasks(JSON.parse(jsonString))
        if (importedTasks.length === 0) {
          throw new Error('导入文件中没有有效的任务数据')
        }

        const uniqueTasks = dataUtils.dedupeTasks(importedTasks, state.tasks)
        const skippedCount = importedTasks.length - uniqueTasks.length

        dispatch({ type: 'MERGE_TASKS', payload: importedTasks })
        dispatch({
          type: 'SET_IMPORT_SUMMARY',
          payload: {
            importedCount: uniqueTasks.length,
            skippedCount,
            totalCount: importedTasks.length
          }
        })

        return { success: true, importedCount: uniqueTasks.length, skippedCount }
      } catch (error) {
        return { success: false, error: error.message }
      }
    },
    [state.tasks]
  )

  // ==================== 计算属性 ====================
  const getFilteredTasks = useCallback(
    (filter = state.currentFilter) => {
      switch (filter) {
        case 'active':
          return state.tasks.filter(task => !task.completed)
        case 'completed':
          return state.tasks.filter(task => task.completed)
        case 'high':
          return state.tasks.filter(task => task.priority === 'high')
        default:
          return [...state.tasks]
      }
    },
    [state.tasks, state.currentFilter]
  )

  const getStats = useCallback(() => {
    const total = state.tasks.length
    const completed = state.tasks.filter(task => task.completed).length
    const active = total - completed
    const highPriority = state.tasks.filter(task => task.priority === 'high').length
    return { total, completed, active, highPriority }
  }, [state.tasks])

  const getCurrentTask = useCallback(() => {
    if (!state.currentTaskId) return null
    return state.tasks.find(task => task.id === state.currentTaskId) || null
  }, [state.tasks, state.currentTaskId])

  // ==================== Context 值 ====================
  const value = {
    state,
    dispatch,

    // 工具函数
    showNotification,
    exportToJson,
    importFromJson,
    getFilteredTasks,
    getStats,
    getCurrentTask,
    saveData,
    loadData,

    // 数据工具
    dataUtils
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

// ==================== 主 Hook ====================
export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within AppProvider')
  }
  return context
}

// ==================== 专用 Hooks ====================
export function useTasks() {
  const { state, dispatch, getFilteredTasks, getStats } = useApp()

  const addTask = useCallback(
    (content, priority = 'medium') => {
      dispatch({ type: 'ADD_TASK', payload: { content, priority } })
    },
    [dispatch]
  )

  const updateTask = useCallback(
    (id, updates) => {
      dispatch({ type: 'UPDATE_TASK', payload: { id, updates } })
    },
    [dispatch]
  )

  const deleteTask = useCallback(
    id => {
      dispatch({ type: 'DELETE_TASK', payload: id })
    },
    [dispatch]
  )

  const toggleTask = useCallback(
    id => {
      dispatch({ type: 'TOGGLE_TASK', payload: id })
    },
    [dispatch]
  )

  const clearCompleted = useCallback(() => {
    dispatch({ type: 'CLEAR_COMPLETED' })
  }, [dispatch])

  const setFilter = useCallback(
    filter => {
      dispatch({ type: 'SET_FILTER', payload: filter })
    },
    [dispatch]
  )

  return {
    tasks: state.tasks,
    currentFilter: state.currentFilter,
    filteredTasks: getFilteredTasks(),
    stats: getStats(),
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    clearCompleted,
    setFilter
  }
}

export function useTheme() {
  const { state, dispatch, showNotification } = useApp()

  const setTheme = useCallback(
    theme => {
      dispatch({ type: 'SET_THEME', payload: theme })

      // 更新 localStorage
      localStorage.setItem('todolist-theme', theme)

      // 更新 HTML 类
      const html = document.documentElement
      if (theme === 'dark') {
        html.classList.add('dark')
      } else if (theme === 'light') {
        html.classList.remove('dark')
      } else {
        // system
        if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
          html.classList.add('dark')
        } else {
          html.classList.remove('dark')
        }
      }

      showNotification('主题已更新', 'success')
    },
    [dispatch, showNotification]
  )

  return {
    theme: state.theme,
    setTheme
  }
}

export function useNotifications() {
  const { state, dispatch } = useApp()

  const showNotification = useCallback(
    (message, type = 'info') => {
      dispatch({ type: 'SET_NOTIFICATION', payload: { message, type } })
      setTimeout(() => {
        dispatch({ type: 'CLEAR_NOTIFICATION' })
      }, 3000)
    },
    [dispatch]
  )

  const clearNotification = useCallback(() => {
    dispatch({ type: 'CLEAR_NOTIFICATION' })
  }, [dispatch])

  return {
    notification: state.notification,
    showNotification,
    clearNotification
  }
}

export function usePanels() {
  const { state, dispatch } = useApp()

  const openDetailPanel = useCallback(
    (taskId = null) => {
      dispatch({ type: 'OPEN_DETAIL_PANEL', payload: taskId })
    },
    [dispatch]
  )

  const closeDetailPanel = useCallback(() => {
    dispatch({ type: 'CLOSE_DETAIL_PANEL' })
  }, [dispatch])

  const openSettings = useCallback(() => {
    dispatch({ type: 'OPEN_SETTINGS' })
  }, [dispatch])

  const closeSettings = useCallback(() => {
    dispatch({ type: 'CLOSE_SETTINGS' })
  }, [dispatch])

  return {
    isDetailPanelOpen: state.isDetailPanelOpen,
    currentTaskId: state.currentTaskId,
    isSettingsOpen: state.isSettingsOpen,
    openDetailPanel,
    closeDetailPanel,
    openSettings,
    closeSettings
  }
}

export default AppContext
