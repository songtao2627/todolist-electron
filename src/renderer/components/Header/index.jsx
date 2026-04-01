import React from 'react'
import { useTheme, usePanels } from '../../context/AppContext'
import './Header.css'

function Header() {
  const { theme, setTheme } = useTheme()
  const { openSettings } = usePanels()

  const handleThemeChange = e => {
    setTheme(e.target.value)
  }

  const handlePinClick = async () => {
    if (window.electronAPI?.toggleAlwaysOnTop) {
      const isPinned = await window.electronAPI.toggleAlwaysOnTop()
      // 可以在这里添加状态更新
    }
  }

  const handleCloseClick = () => {
    if (window.electronAPI?.hideWindow) {
      window.electronAPI.hideWindow()
    }
  }

  return (
    <header className="primary-screen__header app-titlebar" role="banner" aria-label="窗口标题栏">
      <div className="title-row">
        <div className="title-left">
          <h1 className="page-title">Open Donkey</h1>
        </div>
        <div className="title-row-center-spacer" aria-hidden="true"></div>
        <div className="window-controls">
          <select
            className="theme-select-header"
            aria-label="主题"
            title="主题"
            value={theme}
            onChange={handleThemeChange}
          >
            <option value="system">跟随系统</option>
            <option value="light">浅色</option>
            <option value="dark">深色</option>
          </select>
          <button className="win-btn" onClick={openSettings} title="设置">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01A1.65 1.65 0 0 0 10.91 3H11a2 2 0 1 1 4 0h.09a1.65 1.65 0 0 0 1.51 1 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>
          <span className="window-controls-divider" aria-hidden="true"></span>
          <button className="pin-btn" onClick={handlePinClick} title="置顶">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4.76z" />
            </svg>
          </button>
          <button className="win-btn close" onClick={handleCloseClick} title="隐藏到托盘">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>
    </header>
  )
}

export default Header
