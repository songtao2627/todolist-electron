import React, { useState, useEffect, useRef } from 'react'
import { useApp, useNotifications } from '../../context/AppContext'
import './Dialog.css'

function Dialog() {
  const { state, dispatch } = useApp()
  const { showNotification } = useNotifications()
  const [isOpen, setIsOpen] = useState(false)
  const [dialogConfig, setDialogConfig] = useState(null)
  const [editContent, setEditContent] = useState('')
  const [editPriority, setEditPriority] = useState('medium')
  const inputRef = useRef(null)

  // 监听外部对话框状态
  useEffect(() => {
    const handleDialogEvent = (e) => {
      switch (e.detail.type) {
        case 'editTask': {
          const task = state.tasks.find(t => t.id === e.detail.taskId)
          if (task) {
            setEditContent(task.content)
            setEditPriority(task.priority)
            setDialogConfig({
              type: 'editTask',
              taskId: e.detail.taskId,
              title: '编辑任务',
              confirmText: '保存',
              confirmClass: 'btn btn-primary'
            })
            setIsOpen(true)
          }
          break
        }
        case 'deleteTask':
          setDialogConfig({
            type: 'deleteTask',
            taskId: e.detail.taskId,
            title: '确认删除',
            message: '确定要删除这个任务吗？此操作无法撤销。',
            confirmText: '删除',
            confirmClass: 'btn btn-danger',
            icon: 'delete'
          })
          setIsOpen(true)
          break
        case 'clearCompleted': {
          const completedCount = state.tasks.filter(task => task.completed).length
          if (completedCount === 0) {
            showNotification('没有已完成的任务', 'warning')
            return
          }
          setDialogConfig({
            type: 'clearCompleted',
            title: '清除已完成任务',
            message: `确定要清除 ${completedCount} 个已完成任务吗？`,
            confirmText: '确认清除',
            confirmClass: 'btn btn-primary',
            icon: 'warning'
          })
          setIsOpen(true)
          break
        }
        case 'quitApp':
          setDialogConfig({
            type: 'quitApp',
            title: '确认退出应用',
            message: '退出后会关闭当前窗口与托盘驻留。确定现在退出吗？',
            confirmText: '退出应用',
            confirmClass: 'btn btn-danger',
            icon: 'warning',
            onConfirm: e.detail.onConfirm
          })
          setIsOpen(true)
          break
      }
    }
    document.addEventListener('show-dialog', handleDialogEvent)
    return () => document.removeEventListener('show-dialog', handleDialogEvent)
  }, [state.tasks, showNotification])

  // 显示编辑任务对话框
  const showEditTaskDialog = taskId => {
    const task = state.tasks.find(t => t.id === taskId)
    if (!task) return

    setEditContent(task.content)
    setEditPriority(task.priority)
    setDialogConfig({
      type: 'editTask',
      taskId,
      title: '编辑任务',
      confirmText: '保存',
      confirmClass: 'btn btn-primary'
    })
    setIsOpen(true)
  }

  // 显示删除确认对话框
  const showDeleteTaskDialog = taskId => {
    setDialogConfig({
      type: 'deleteTask',
      taskId,
      title: '确认删除',
      message: '确定要删除这个任务吗？此操作无法撤销。',
      confirmText: '删除',
      confirmClass: 'btn btn-danger',
      icon: 'delete'
    })
    setIsOpen(true)
  }

  // 显示清除已完成对话框
  const showClearCompletedDialog = () => {
    const completedCount = state.tasks.filter(task => task.completed).length
    if (completedCount === 0) {
      showNotification('没有已完成的任务', 'warning')
      return
    }

    setDialogConfig({
      type: 'clearCompleted',
      title: '清除已完成任务',
      message: `确定要清除 ${completedCount} 个已完成任务吗？`,
      confirmText: '确认清除',
      confirmClass: 'btn btn-primary',
      icon: 'warning'
    })
    setIsOpen(true)
  }

  // 显示退出应用对话框
  const showQuitAppDialog = (onConfirm) => {
    setDialogConfig({
      type: 'quitApp',
      title: '确认退出应用',
      message: '退出后会关闭当前窗口与托盘驻留。确定现在退出吗？',
      confirmText: '退出应用',
      confirmClass: 'btn btn-danger',
      icon: 'warning',
      onConfirm
    })
    setIsOpen(true)
  }

  // 关闭对话框
  const closeDialog = () => {
    setIsOpen(false)
    setDialogConfig(null)
  }

  // 处理确认
  const handleConfirm = () => {
    if (!dialogConfig) return

    switch (dialogConfig.type) {
      case 'editTask': {
        const trimmedContent = editContent.trim()
        if (!trimmedContent) {
          showNotification('任务内容不能为空', 'warning')
          return
        }
        dispatch({
          type: 'UPDATE_TASK',
          payload: {
            id: dialogConfig.taskId,
            updates: { content: trimmedContent, priority: editPriority }
          }
        })
        showNotification('任务更新成功', 'success')
        break
      }
      case 'deleteTask':
        dispatch({ type: 'DELETE_TASK', payload: dialogConfig.taskId })
        showNotification('任务已删除', 'success')
        break
      case 'clearCompleted':
        dispatch({ type: 'CLEAR_COMPLETED' })
        showNotification('已清除已完成任务', 'success')
        break
      case 'quitApp':
        if (dialogConfig.onConfirm) {
          dialogConfig.onConfirm()
        }
        break
    }

    closeDialog()
  }

  // 点击遮罩关闭
  const handleOverlayClick = e => {
    if (e.target === e.currentTarget) {
      closeDialog()
    }
  }

  // ESC 键关闭
  useEffect(() => {
    const handleKeyDown = e => {
      if (e.key === 'Escape' && isOpen) {
        closeDialog()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  // 自动聚焦输入框
  useEffect(() => {
    if (isOpen && dialogConfig?.type === 'editTask' && inputRef.current) {
      setTimeout(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      }, 0)
    }
  }, [isOpen, dialogConfig])

  if (!isOpen || !dialogConfig) return null

  return (
    <div className="dialog-overlay" onClick={handleOverlayClick}>
      <div className="dialog-content">
        {dialogConfig.type === 'editTask' ? (
          // 编辑任务对话框
          <>
            <h3 className="dialog-title">{dialogConfig.title}</h3>
            <div className="dialog-form">
              <div className="form-group">
                <label className="form-label">任务内容</label>
                <input
                  ref={inputRef}
                  type="text"
                  value={editContent}
                  onChange={e => setEditContent(e.target.value)}
                  className="glass-input"
                />
              </div>
              <div className="form-group">
                <label className="form-label">优先级</label>
                <select
                  value={editPriority}
                  onChange={e => setEditPriority(e.target.value)}
                  className="glass-select"
                >
                  <option value="low">低优先级</option>
                  <option value="medium">中优先级</option>
                  <option value="high">高优先级</option>
                </select>
              </div>
            </div>
          </>
        ) : (
          // 确认对话框
          <div className="text-center">
            {dialogConfig.icon === 'delete' && (
              <div className="dialog-icon-container red">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  ></path>
                </svg>
              </div>
            )}
            {dialogConfig.icon === 'warning' && (
              <div className="dialog-icon-container orange">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h5a2 2 0 012 2v1"
                  ></path>
                </svg>
              </div>
            )}
            <h3 className="dialog-message">{dialogConfig.title}</h3>
            <p className="dialog-description">{dialogConfig.message}</p>
          </div>
        )}

        <div className="dialog-buttons">
          <button className="btn btn-secondary" onClick={closeDialog}>
            取消
          </button>
          <button className={dialogConfig.confirmClass} onClick={handleConfirm}>
            {dialogConfig.confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

// 导出对话框函数供外部调用
export function useDialog() {
  const [dialog, setDialog] = useState(null)

  const openEditTask = taskId => {
    const event = new CustomEvent('show-dialog', {
      detail: {
        type: 'editTask',
        taskId
      }
    })
    document.dispatchEvent(event)
  }

  const openDeleteTask = taskId => {
    const event = new CustomEvent('show-dialog', {
      detail: {
        type: 'deleteTask',
        taskId
      }
    })
    document.dispatchEvent(event)
  }

  const openClearCompleted = () => {
    const event = new CustomEvent('show-dialog', {
      detail: {
        type: 'clearCompleted'
      }
    })
    document.dispatchEvent(event)
  }

  const openQuitApp = (onConfirm) => {
    const event = new CustomEvent('show-dialog', {
      detail: {
        type: 'quitApp',
        onConfirm
      }
    })
    document.dispatchEvent(event)
  }

  return {
    openEditTask,
    openDeleteTask,
    openClearCompleted,
    openQuitApp
  }
}

export default Dialog
