import React, { useState, useEffect } from 'react'
import { usePanels, useNotifications } from '../../context/AppContext'
import { useDialog } from '../Dialog'
import './Settings.css'

function SettingsPanel() {
  const { isSettingsOpen, closeSettings } = usePanels()
  const { showNotification } = useNotifications()
  const { openQuitApp } = useDialog()
  const [storageInfo, setStorageInfo] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  // ESC 键关闭
  useEffect(() => {
    const handleKeyDown = e => {
      if (e.key === 'Escape' && isSettingsOpen) {
        closeSettings()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isSettingsOpen, closeSettings])

  // 打开时加载存储信息
  useEffect(() => {
    if (isSettingsOpen) {
      loadStorageInfo()
    }
  }, [isSettingsOpen])

  const loadStorageInfo = async () => {
    setIsLoading(true)
    try {
      if (window.electronAPI?.getStorageInfo) {
        const info = await window.electronAPI.getStorageInfo()
        setStorageInfo(info)
      }
    } catch (error) {
      console.error('获取存储信息失败:', error)
      showNotification('读取设置信息失败', 'error')
    } finally {
      setIsLoading(false)
    }
  }

  const copyPath = async path => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(path)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = path
        textarea.setAttribute('readonly', 'true')
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
      }
      showNotification('路径已复制', 'success')
    } catch (error) {
      console.error('复制路径失败:', error)
      showNotification('复制路径失败', 'error')
    }
  }

  const openPath = async path => {
    try {
      if (window.electronAPI?.openPath) {
        const result = await window.electronAPI.openPath(path)
        if (!result?.success) {
          showNotification(result?.message || '打开路径失败', 'error')
          return
        }
        showNotification('已打开所在位置', 'success')
      }
    } catch (error) {
      console.error('打开路径失败:', error)
      showNotification('打开路径失败', 'error')
    }
  }

  const quitApp = () => {
    console.log('quitApp called')
    openQuitApp(async () => {
      try {
        console.log('electronAPI.quitApp exists:', !!window.electronAPI?.quitApp)
        if (window.electronAPI?.quitApp) {
          console.log('Calling electronAPI.quitApp')
          const result = await window.electronAPI.quitApp()
          console.log('electronAPI.quitApp result:', result)
        }
      } catch (error) {
        console.error('退出应用失败:', error)
        showNotification('退出应用失败', 'error')
      }
    })
  }

  const escapeHtml = value => {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
  }

  if (!isSettingsOpen) return null

  const pathItems = storageInfo
    ? [
        ['用户数据目录', storageInfo.userDataDir, '推荐直接备份整个目录'],
        ['任务数据文件', storageInfo.dataFilePath, '迁移到新机器时优先复制这个文件'],
        ['备份文件', storageInfo.backupFilePath, '主文件损坏时可用于恢复'],
        ['日志目录', storageInfo.logsDir, '排查问题时可一并打包'],
        ['应用目录', storageInfo.appPath, '当前应用资源所在位置'],
        ['可执行文件', storageInfo.exePath, '定位当前运行的程序']
      ]
    : []

  return (
    <div id="settingsPanel" className="secondary-screen settings-screen open">
      <header
        className="secondary-screen__header app-titlebar"
        role="banner"
        aria-label="设置标题栏"
      >
        <div className="title-row">
          <div className="title-left">
            <h3 className="page-title" id="settingsTitleBar">
              设置与数据路径
            </h3>
          </div>
          <div className="title-row-center-spacer" aria-hidden="true"></div>
          <div className="window-controls">
            <button
              type="button"
              className="win-btn close"
              onClick={closeSettings}
              title="关闭设置"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* 路径与迁移 */}
      <section className="secondary-screen__section settings-section">
        <div className="glass detail-card settings-card">
          <div className="task-list-header detail-card-header">
            <div className="header-top">
              <div className="header-left">
                <h4 className="task-list-title">路径与迁移</h4>
              </div>
            </div>
          </div>
          <div className="detail-card-body settings-body">
            <div className="detail-info settings-intro">
              复制或打开这些路径，即可完成备份、迁移和分发。
            </div>
            <div className="settings-list">
              {isLoading ? (
                <div className="settings-loading">加载中...</div>
              ) : (
                pathItems.map(([label, value, hint], index) => (
                  <section key={index} className="settings-item detail-info">
                    <div className="settings-item__header">
                      <h4 className="settings-item__title">{label}</h4>
                      <div className="settings-item__actions">
                        <button
                          type="button"
                          className="btn btn-secondary settings-action-btn"
                          onClick={() => copyPath(value)}
                          disabled={!value || value === '-'}
                        >
                          复制
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary settings-action-btn"
                          onClick={() => openPath(value)}
                          disabled={!value || value === '-'}
                        >
                          打开
                        </button>
                      </div>
                    </div>
                    <code className="settings-path">{escapeHtml(value || '-')}</code>
                    <p className="settings-hint">{escapeHtml(hint || '')}</p>
                  </section>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 使用建议 */}
      <section className="secondary-screen__section settings-section">
        <div className="glass detail-card settings-card">
          <div className="task-list-header detail-card-header">
            <div className="header-top">
              <div className="header-left">
                <h4 className="task-list-title">使用建议</h4>
              </div>
            </div>
          </div>
          <div className="detail-card-body settings-help">
            <p>
              迁移建议：先关闭应用，再复制"用户数据目录"，或者至少复制"任务数据文件"和"备份文件"。
            </p>
            <p>分发建议：如果只是把数据交给别人，直接发送导出的 JSON，或复制上面的数据文件即可。</p>
          </div>
        </div>
      </section>

      {/* 退出应用 */}
      <section className="secondary-screen__section settings-section">
        <div className="glass detail-card detail-actions-card settings-actions-card">
          <div className="detail-actions">
            <div className="settings-exit-copy">退出会关闭当前应用窗口与托盘驻留。</div>
            <button type="button" className="btn btn-danger" onClick={quitApp}>
              退出应用
            </button>
          </div>
        </div>
      </section>


    </div>
  )
}

export default SettingsPanel
