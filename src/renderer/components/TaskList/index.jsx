import React from 'react'
import { useTasks, usePanels, useApp } from '../../context/AppContext'
import './TaskList.css'

function TaskListCard() {
  const { filteredTasks, stats, toggleTask, setFilter, currentFilter } = useTasks()
  const { openDetailPanel } = usePanels()
  const { dispatch } = useApp()

  const handleFilterChange = newFilter => {
    setFilter(newFilter)
  }

  const handleAddTask = () => {
    openDetailPanel(null)
  }

  const handleToggleTask = taskId => {
    toggleTask(taskId)
  }

  const handleEditTask = taskId => {
    openDetailPanel(taskId)
  }

  const handleDeleteTask = taskId => {
    if (window.confirm('确定要删除这个任务吗？')) {
      dispatch({ type: 'DELETE_TASK', payload: taskId })
    }
  }

  const formatDate = dateString => {
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-CN')
  }

  const getPriorityText = priority => {
    const map = { low: '低', medium: '中', high: '高' }
    return map[priority] || '中'
  }

  return (
    <section>
      <div className="glass task-list-card">
        <div className="task-list-header">
          <div className="header-top">
            <div className="header-left">
              <h2 className="task-list-title">待办事项</h2>
              <span className="task-count">{filteredTasks.length} 个</span>
            </div>
            <button className="btn btn-primary btn-add-task" onClick={handleAddTask}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                width="16"
                height="16"
              >
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              添加任务
            </button>
          </div>
          <div className="filter-row">
            {['all', 'active', 'completed', 'high'].map(f => (
              <button
                key={f}
                className={`filter-btn ${currentFilter === f ? 'active' : ''}`}
                onClick={() => handleFilterChange(f)}
              >
                {{ all: '全部', active: '未完成', completed: '已完成', high: '高优先级' }[f]}
              </button>
            ))}
          </div>
        </div>
        <div className="task-list">
          {filteredTasks.length === 0 ? (
            <div className="empty-state">
              <svg className="empty-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.5"
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2"
                ></path>
              </svg>
              <p className="empty-title">暂无待办事项</p>
            </div>
          ) : (
            filteredTasks.map(task => (
              <div key={task.id} className={`task-item ${task.completed ? 'completed' : ''}`}>
                <div
                  className={`task-checkbox ${task.completed ? 'checked' : ''}`}
                  onClick={() => handleToggleTask(task.id)}
                ></div>
                <div className="task-content">{task.content}</div>
                <div className={`task-priority priority-${task.priority}`}>
                  {getPriorityText(task.priority)}
                </div>
                <div className="task-date">{formatDate(task.createdAt)}</div>
                <div className="task-actions">
                  <button
                    className="task-action-btn edit"
                    onClick={() => handleEditTask(task.id)}
                    title="编辑"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                  </button>
                  <button
                    className="task-action-btn delete"
                    onClick={() => handleDeleteTask(task.id)}
                    title="删除"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="3 6 5 6 21 6"></polyline>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  )
}

export default TaskListCard
