import React, { useState, useEffect } from 'react'
import { useApp, usePanels, useNotifications } from '../../context/AppContext'
import './TaskDetail.css'

function TaskDetailPanel() {
  const { state, dispatch } = useApp()
  const { isDetailPanelOpen, currentTaskId } = state
  const { closeDetailPanel } = usePanels()
  const { showNotification } = useNotifications()

  const [content, setContent] = useState('')
  const [priority, setPriority] = useState('medium')
  const [completed, setCompleted] = useState(false)
  const [createdAt, setCreatedAt] = useState('-')
  const [updatedAt, setUpdatedAt] = useState('-')

  // 加载任务数据
  useEffect(() => {
    if (currentTaskId) {
      const task = state.tasks.find(t => t.id === currentTaskId)
      if (task) {
        setContent(task.content)
        setPriority(task.priority)
        setCompleted(task.completed)
        setCreatedAt(formatDate(task.createdAt))
        setUpdatedAt(task.updatedAt ? formatDate(task.updatedAt) : formatDate(task.createdAt))
      }
    } else {
      // 新建任务
      setContent('')
      setPriority('medium')
      setCompleted(false)
      setCreatedAt('-')
      setUpdatedAt('-')
    }
  }, [currentTaskId, state.tasks])

  // ESC 键关闭面板
  useEffect(() => {
    const handleKeyDown = e => {
      if (e.key === 'Escape' && isDetailPanelOpen) {
        closeDetailPanel()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isDetailPanelOpen, closeDetailPanel])

  // 点击面板外部关闭
  useEffect(() => {
    const handleClickOutside = e => {
      if (!isDetailPanelOpen) return
      const panel = document.getElementById('taskDetailPanel')
      if (panel && panel.contains(e.target)) return
      if (e.target.closest('.app-titlebar')) return
      if (e.target.closest('.task-item')) return
      if (e.target.closest('.btn-add-task')) return
      closeDetailPanel()
    }
    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [isDetailPanelOpen, closeDetailPanel])

  const formatDate = dateString => {
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-CN')
  }

  const handleSubmit = e => {
    e.preventDefault()

    const trimmedContent = content.trim()
    if (!trimmedContent) {
      showNotification('任务内容不能为空', 'warning')
      return
    }

    if (currentTaskId) {
      // 更新现有任务
      dispatch({
        type: 'UPDATE_TASK',
        payload: {
          id: currentTaskId,
          updates: { content: trimmedContent, priority, completed }
        }
      })
      showNotification('任务更新成功', 'success')
    } else {
      // 创建新任务
      dispatch({
        type: 'ADD_TASK',
        payload: { content: trimmedContent, priority }
      })
      showNotification('任务添加成功', 'success')
    }

    closeDetailPanel()
  }

  const handleDelete = () => {
    if (!currentTaskId) return

    if (window.confirm('确定要删除这个任务吗？')) {
      dispatch({ type: 'DELETE_TASK', payload: currentTaskId })
      showNotification('任务已删除', 'success')
      closeDetailPanel()
    }
  }

  const handleClose = () => {
    closeDetailPanel()
  }

  if (!isDetailPanelOpen) return null

  const title = currentTaskId ? '编辑任务' : '新建任务'

  return (
    <div id="taskDetailPanel" className="secondary-screen task-detail-panel open">
      <header
        className="secondary-screen__header app-titlebar"
        role="banner"
        aria-label="任务详情标题栏"
      >
        <div className="title-row">
          <div className="title-left">
            <h3 className="page-title" id="detailTitleBar">
              {title}
            </h3>
          </div>
          <div className="title-row-center-spacer" aria-hidden="true"></div>
          <div className="window-controls">
            <button type="button" className="win-btn close" onClick={handleClose} title="关闭面板">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>
      </header>

      <form id="detailForm" className="detail-form-shell" onSubmit={handleSubmit}>
        {/* 任务内容卡片 */}
        <section className="secondary-screen__section detail-section">
          <div className="glass detail-card detail-editor-card">
            <div className="task-list-header detail-card-header">
              <div className="header-top">
                <div className="header-left">
                  <h4 className="task-list-title">任务内容</h4>
                </div>
              </div>
            </div>
            <div className="detail-card-body">
              <div className="detail-form-group">
                <textarea
                  id="detailContent"
                  className="detail-textarea"
                  rows="4"
                  placeholder="任务内容..."
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  autoFocus
                ></textarea>
              </div>
            </div>
          </div>
        </section>

        {/* 任务设置卡片 */}
        <section className="secondary-screen__section detail-section">
          <div className="glass detail-card detail-meta-card">
            <div className="task-list-header detail-card-header">
              <div className="header-top">
                <div className="header-left">
                  <h4 className="task-list-title">任务设置</h4>
                </div>
              </div>
            </div>
            <div className="detail-card-body">
              <div className="detail-form-group">
                <label className="detail-label" htmlFor="detailPriority">
                  优先级
                </label>
                <select
                  id="detailPriority"
                  className="detail-select"
                  value={priority}
                  onChange={e => setPriority(e.target.value)}
                >
                  <option value="low">低优先级</option>
                  <option value="medium">中优先级</option>
                  <option value="high">高优先级</option>
                </select>
              </div>
              <div className="detail-form-group">
                <label className="detail-label">状态</label>
                <div className="detail-status">
                  <label className="detail-checkbox-label">
                    <input
                      type="checkbox"
                      id="detailCompleted"
                      className="detail-checkbox"
                      checked={completed}
                      onChange={e => setCompleted(e.target.checked)}
                    />
                    <span>已完成</span>
                  </label>
                </div>
              </div>
              <div className="detail-info-grid">
                <div className="detail-info-item">
                  <label className="detail-label">创建时间</label>
                  <div id="detailCreatedAt" className="detail-info">
                    {createdAt}
                  </div>
                </div>
                <div className="detail-info-item">
                  <label className="detail-label">最后更新</label>
                  <div id="detailUpdatedAt" className="detail-info">
                    {updatedAt}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 操作按钮卡片 */}
        <section className="secondary-screen__section detail-section">
          <div className="glass detail-card detail-actions-card">
            <div className="detail-actions">
              {currentTaskId && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  id="detailDeleteBtn"
                  onClick={handleDelete}
                >
                  删除任务
                </button>
              )}
              <button type="submit" className="btn btn-primary">
                {currentTaskId ? '保存更改' : '添加任务'}
              </button>
            </div>
          </div>
        </section>
      </form>
    </div>
  )
}

export default TaskDetailPanel
