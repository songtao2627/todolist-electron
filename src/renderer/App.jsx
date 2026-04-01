import React from 'react'
import { AppProvider, useApp } from './context/AppContext'
import Header from './components/Header'
import TaskListCard from './components/TaskList'
import StatsCard from './components/Stats'
import TaskDetailPanel from './components/TaskDetail'
import Dialog from './components/Dialog'
import SettingsPanel from './components/Settings'
import ErrorBoundary from './components/ErrorBoundary'
import './styles/index.css'

function AppContent() {
  const { state } = useApp()
  const { isLoading, notification, isDetailPanelOpen, isSettingsOpen } = state

  if (isLoading) {
    return (
      <div className="app-loading-mask">
        <div className="app-loading-mask__inner">
          <div className="app-loading-mask__spinner" aria-hidden="true"></div>
          <p className="app-loading-mask__text">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`container ${(isDetailPanelOpen || isSettingsOpen) ? 'screen-open' : ''}`}>
      <div className="primary-screen" aria-hidden={isDetailPanelOpen || isSettingsOpen ? 'true' : 'false'}>
        <ErrorBoundary>
          <Header />
        </ErrorBoundary>

        <ErrorBoundary>
          <TaskListCard />
        </ErrorBoundary>
        <ErrorBoundary>
          <StatsCard />
        </ErrorBoundary>
      </div>

      {/* 次要屏幕 - 任务详情面板 */}
      <ErrorBoundary>
        <TaskDetailPanel />
      </ErrorBoundary>

      {/* 次要屏幕 - 设置面板 */}
      <ErrorBoundary>
        <SettingsPanel />
      </ErrorBoundary>

      {/* 模态对话框 */}
      <ErrorBoundary>
        <Dialog />
      </ErrorBoundary>

      {/* 通知组件 */}
      {notification && (
        <div className={`notification ${notification.type}`}>{notification.message}</div>
      )}
    </div>
  )
}

function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  )
}

export default App
