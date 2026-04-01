import { showNotification } from '../utils/notify.js'
import { ScreenManager } from './screenManager.js'

export class SettingsPanel {
  constructor(options = {}) {
    this.panel = document.getElementById('settingsPanel')
    this.screenManager = options.screenManager ?? new ScreenManager()
    this.dialog = options.dialog ?? null
    this.renderShell()
    this.initElements()
    this.bindEvents()
  }

  renderShell() {
    if (!this.panel) return

    this.panel.innerHTML = `
      <header class="secondary-screen__header app-titlebar" role="banner" aria-label="设置标题栏">
        <div class="title-row">
          <div class="title-left">
            <h3 class="page-title" id="settingsTitleBar">设置与数据路径</h3>
          </div>
          <div class="title-row-center-spacer" aria-hidden="true"></div>
          <div class="window-controls">
            <button type="button" class="win-btn close" id="closeSettingsBtn" title="关闭设置">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>
      </header>
      <section class="secondary-screen__section settings-section">
        <div class="glass detail-card settings-card">
          <div class="task-list-header detail-card-header">
            <div class="header-top">
              <div class="header-left">
                <h4 class="task-list-title">路径与迁移</h4>
              </div>
            </div>
          </div>
          <div class="detail-card-body settings-body">
            <div class="detail-info settings-intro" id="settingsSubtitle">
              复制或打开这些路径，即可完成备份、迁移和分发。
            </div>
            <div class="settings-list" id="settingsList"></div>
          </div>
        </div>
      </section>
      <section class="secondary-screen__section settings-section">
        <div class="glass detail-card settings-card">
          <div class="task-list-header detail-card-header">
            <div class="header-top">
              <div class="header-left">
                <h4 class="task-list-title">使用建议</h4>
              </div>
            </div>
          </div>
          <div class="detail-card-body settings-help">
            <p>迁移建议：先关闭应用，再复制“用户数据目录”，或者至少复制“任务数据文件”和“备份文件”。</p>
            <p>分发建议：如果只是把数据交给别人，直接发送导出的 JSON，或复制上面的数据文件即可。</p>
          </div>
        </div>
      </section>
      <section class="secondary-screen__section settings-section">
        <div class="glass detail-card detail-actions-card settings-actions-card">
          <div class="detail-actions">
            <div class="settings-exit-copy">
              退出会关闭当前应用窗口与托盘驻留。
            </div>
            <button type="button" class="btn btn-danger" id="quitAppBtn">
              退出应用
            </button>
          </div>
        </div>
      </section>
    `
  }

  initElements() {
    this.closeBtn = document.getElementById('closeSettingsBtn')
    this.list = document.getElementById('settingsList')
    this.quitBtn = document.getElementById('quitAppBtn')
  }

  bindEvents() {
    this.closeBtn?.addEventListener('click', () => this.close())
    this.quitBtn?.addEventListener('click', () => this.quitApp())

    this.panel?.addEventListener('click', async event => {
      const button = event.target.closest('[data-action]')
      if (!button) return

      const action = button.getAttribute('data-action')
      const targetPath = button.getAttribute('data-path')
      if (!targetPath || targetPath === '-') return

      if (action === 'copy') {
        await this.copyPath(targetPath)
        return
      }

      if (action === 'open') {
        await this.openPath(targetPath)
      }
    })

    document.addEventListener('keydown', this.onKeyDown)
  }

  onKeyDown = event => {
    if (event.key === 'Escape' && this.isOpen()) {
      this.close()
    }
  }

  async open() {
    if (!this.panel) return

    try {
      const storageInfo = await window.electronAPI?.getStorageInfo?.()
      if (!storageInfo) {
        showNotification('读取设置信息失败', 'error')
        return
      }

      this.renderList(storageInfo)
      this.screenManager.open(this.panel)
    } catch (error) {
      console.error('获取存储信息失败:', error)
      showNotification('读取设置信息失败', 'error')
    }
  }

  renderList(storageInfo) {
    if (!this.list) return

    const items = [
      ['用户数据目录', storageInfo.userDataDir, '推荐直接备份整个目录'],
      ['任务数据文件', storageInfo.dataFilePath, '迁移到新机器时优先复制这个文件'],
      ['备份文件', storageInfo.backupFilePath, '主文件损坏时可用于恢复'],
      ['日志目录', storageInfo.logsDir, '排查问题时可一并打包'],
      ['应用目录', storageInfo.appPath, '当前应用资源所在位置'],
      ['可执行文件', storageInfo.exePath, '定位当前运行的程序']
    ]

    this.list.innerHTML = items
      .map(([label, value, hint]) => this.renderPathItem(label, value, hint))
      .join('')
  }

  renderPathItem(label, value, hint) {
    const safeValue = this.escapeHtml(value || '-')
    const safeHint = this.escapeHtml(hint || '')

    return `
      <section class="settings-item detail-info">
        <div class="settings-item__header">
          <h4 class="settings-item__title">${this.escapeHtml(label)}</h4>
          <div class="settings-item__actions">
            <button type="button" class="btn btn-secondary settings-action-btn" data-action="copy" data-path="${safeValue}">
              复制
            </button>
            <button type="button" class="btn btn-primary settings-action-btn" data-action="open" data-path="${safeValue}">
              打开
            </button>
          </div>
        </div>
        <code class="settings-path">${safeValue}</code>
        <p class="settings-hint">${safeHint}</p>
      </section>
    `
  }

  async copyPath(targetPath) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(targetPath)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = targetPath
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

  async openPath(targetPath) {
    try {
      const result = await window.electronAPI?.openPath?.(targetPath)
      if (!result?.success) {
        showNotification(result?.message || '打开路径失败', 'error')
        return
      }
      showNotification('已打开所在位置', 'success')
    } catch (error) {
      console.error('打开路径失败:', error)
      showNotification('打开路径失败', 'error')
    }
  }

  async quitApp() {
    if (this.dialog?.showDialog) {
      this.dialog.showDialog({
        content: `
          <div class="text-center">
            <div class="dialog-icon-container orange">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h5a2 2 0 012 2v1"></path>
              </svg>
            </div>
            <h3 class="dialog-message">确认退出应用</h3>
            <p class="dialog-description">退出后会关闭当前窗口与托盘驻留。确定现在退出吗？</p>
          </div>
        `,
        confirmText: '退出应用',
        confirmClass: 'btn btn-danger',
        onConfirm: async close => {
          close()
          await this.performQuitApp()
        }
      })
      return
    }

    await this.performQuitApp()
  }

  async performQuitApp() {
    try {
      await window.electronAPI?.quitApp?.()
    } catch (error) {
      console.error('退出应用失败:', error)
      showNotification('退出应用失败', 'error')
    }
  }

  close() {
    if (!this.panel) return

    this.screenManager.close(this.panel)
  }

  isOpen() {
    return this.panel?.classList.contains('open') ?? false
  }

  escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
  }
}

export default SettingsPanel
