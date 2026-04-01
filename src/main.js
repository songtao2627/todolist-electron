const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  screen,
  Tray,
  Menu,
  nativeImage,
  shell
} = require('electron')
const path = require('path')
const fs = require('fs').promises

let mainWindow
let tray
let isQuitting = false
let isAlwaysOnTop = true

const DATA_FILE_VERSION = 1

// IPC 安全：允许的对话框选项白名单
const ALLOWED_DIALOG_OPTIONS = ['title', 'defaultPath', 'filters', 'properties', 'buttonLabel']

// IPC 安全：过滤对话框选项，移除危险字段
function sanitizeDialogOptions(options) {
  if (!options || typeof options !== 'object') return {}

  const sanitized = {}
  for (const key of ALLOWED_DIALOG_OPTIONS) {
    if (options[key] !== undefined) {
      sanitized[key] = options[key]
    }
  }
  return sanitized
}

function getDataFilePath() {
  return path.join(app.getPath('userData'), 'todolist-data.json')
}

function getBackupFilePath() {
  return path.join(app.getPath('userData'), 'todolist-data.backup.json')
}

function getTempFilePath() {
  return path.join(app.getPath('userData'), 'todolist-data.tmp.json')
}

function getStorageInfo() {
  return {
    userDataDir: app.getPath('userData'),
    logsDir: app.getPath('logs'),
    dataFilePath: getDataFilePath(),
    backupFilePath: getBackupFilePath(),
    tempFilePath: getTempFilePath(),
    appPath: app.getAppPath(),
    exePath: app.getPath('exe')
  }
}

function createDefaultDataEnvelope() {
  return {
    version: DATA_FILE_VERSION,
    tasks: []
  }
}

function upgradeDataEnvelopeV1(rawData) {
  if (Array.isArray(rawData)) {
    return {
      version: 1,
      tasks: rawData
    }
  }

  if (!rawData || typeof rawData !== 'object') {
    return createDefaultDataEnvelope()
  }

  if (Array.isArray(rawData.tasks)) {
    return {
      version: 1,
      tasks: rawData.tasks
    }
  }

  return createDefaultDataEnvelope()
}

function migrateDataEnvelope(rawData) {
  if (Array.isArray(rawData)) {
    return upgradeDataEnvelopeV1(rawData)
  }

  if (!rawData || typeof rawData !== 'object') {
    return createDefaultDataEnvelope()
  }

  const startVersion =
    Number.isInteger(rawData.version) && rawData.version > 0 ? rawData.version : 0

  let currentData = rawData
  let currentVersion = startVersion

  while (currentVersion < DATA_FILE_VERSION) {
    switch (currentVersion + 1) {
      case 1:
        currentData = upgradeDataEnvelopeV1(currentData)
        currentVersion = 1
        break
      default:
        return createDefaultDataEnvelope()
    }
  }

  return currentData
}

function normalizeTask(task) {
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
}

function normalizeDataEnvelope(rawData) {
  const migratedData = migrateDataEnvelope(rawData)

  return {
    version:
      Number.isInteger(migratedData.version) && migratedData.version > 0
        ? migratedData.version
        : DATA_FILE_VERSION,
    tasks: Array.isArray(migratedData.tasks)
      ? migratedData.tasks.map(normalizeTask).filter(Boolean)
      : []
  }
}

function showWindow() {
  if (!mainWindow) return

  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize
  const windowWidth = 380
  const windowHeight = 520
  mainWindow.setPosition(screenWidth - windowWidth - 16, screenHeight - windowHeight - 16)
  mainWindow.show()
  mainWindow.focus()
}

function buildTrayMenu() {
  return Menu.buildFromTemplate([
    {
      label: '显示主窗口',
      click: () => showWindow()
    },
    { type: 'separator' },
    {
      label: '窗口置顶',
      type: 'checkbox',
      checked: isAlwaysOnTop,
      click: () => {
        isAlwaysOnTop = !isAlwaysOnTop
        if (mainWindow) {
          mainWindow.setAlwaysOnTop(isAlwaysOnTop)
        }
        tray?.setContextMenu(buildTrayMenu())
      }
    },
    { type: 'separator' },
    {
      label: '退出应用',
      click: () => {
        isQuitting = true
        app.quit()
      }
    }
  ])
}

function getIconPath() {
  let iconPath
  if (app.isPackaged) {
    iconPath = path.join(process.resourcesPath, 'assets', 'icon.png')
    console.log('Packaged app icon path:', iconPath)
  } else {
    iconPath = path.join(app.getAppPath(), 'assets', 'icon.png')
    console.log('Dev app icon path:', iconPath)
  }
  console.log('Icon path exists:', require('fs').existsSync(iconPath))
  return iconPath
}

function createTray() {
  const iconPath = getIconPath()
  let trayIcon = nativeImage.createFromPath(iconPath)

  if (process.platform === 'win32') {
    trayIcon = trayIcon.resize({ width: 16, height: 16 })
  }

  tray = new Tray(trayIcon)
  tray.setToolTip('Open Donkey - 小叫驴')
  tray.setContextMenu(buildTrayMenu())

  tray.on('click', () => {
    if (!mainWindow) return

    if (mainWindow.isVisible()) {
      mainWindow.hide()
    } else {
      showWindow()
    }
  })
}

function createMainWindow() {
  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize

  mainWindow = new BrowserWindow({
    width: 380,
    height: 520,
    x: screenWidth - 396,
    y: screenHeight - 536,
    show: true,
    frame: false,
    resizable: false,
    transparent: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    alwaysOnTop: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, '../preload/index.js')
    },
    title: 'Open Donkey - 小叫驴',
    icon: getIconPath()
  })

  // 根据环境加载不同的入口
  const isDev = process.env.NODE_ENV === 'development' || process.env.ELECTRON_RENDERER_URL

  if (isDev) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/renderer/index.html'))
  }

  mainWindow.setBackgroundColor('#00000000')

  // 仅在开发环境打开 DevTools
  if (isDev) {
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  }

  mainWindow.on('close', event => {
    if (!isQuitting) {
      event.preventDefault()
      mainWindow.hide()
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  createMainWindow()
  createTray()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createMainWindow()
  }
  showWindow()
})

app.on('window-all-closed', () => {})

app.on('before-quit', () => {
  isQuitting = true
})

ipcMain.handle('save-data', async (event, data) => {
  try {
    const filePath = getDataFilePath()
    const backupFilePath = getBackupFilePath()
    const tempFilePath = getTempFilePath()
    const dir = path.dirname(filePath)
    const normalizedData = normalizeDataEnvelope(data)

    try {
      await fs.access(dir)
    } catch {
      await fs.mkdir(dir, { recursive: true })
    }

    try {
      await fs.copyFile(filePath, backupFilePath)
    } catch {
      // 忽略首次写入时不存在旧文件的情况
    }

    await fs.writeFile(tempFilePath, JSON.stringify(normalizedData, null, 2), 'utf8')
    await fs.rename(tempFilePath, filePath)

    return { success: true, message: '数据保存成功', version: normalizedData.version }
  } catch (error) {
    console.error('保存数据失败:', error)
    return { success: false, message: `数据保存失败: ${error.message}` }
  }
})

ipcMain.handle('load-data', async () => {
  try {
    const filePath = getDataFilePath()
    const backupFilePath = getBackupFilePath()

    try {
      await fs.access(filePath)
    } catch {
      return { success: true, data: createDefaultDataEnvelope() }
    }

    try {
      const data = await fs.readFile(filePath, 'utf8')
      return { success: true, data: normalizeDataEnvelope(JSON.parse(data)) }
    } catch (primaryError) {
      console.warn('主数据文件读取失败，尝试从备份恢复:', primaryError)
      const backupData = await fs.readFile(backupFilePath, 'utf8')
      return {
        success: true,
        data: normalizeDataEnvelope(JSON.parse(backupData)),
        recoveredFromBackup: true
      }
    }
  } catch (error) {
    console.error('加载数据失败:', error)
    return {
      success: false,
      message: `加载数据失败: ${error.message}`,
      data: createDefaultDataEnvelope()
    }
  }
})

ipcMain.handle('show-save-dialog', async (event, options) => {
  const sanitizedOptions = sanitizeDialogOptions(options)
  return dialog.showSaveDialog(mainWindow, sanitizedOptions)
})

ipcMain.handle('show-open-dialog', async (event, options) => {
  const sanitizedOptions = sanitizeDialogOptions(options)
  return dialog.showOpenDialog(mainWindow, sanitizedOptions)
})

ipcMain.handle('get-storage-info', () => getStorageInfo())
ipcMain.handle('open-path', async (event, targetPath) => {
  if (typeof targetPath !== 'string' || !targetPath.trim()) {
    return { success: false, message: '路径不能为空' }
  }

  try {
    const stats = await fs.stat(targetPath)
    if (stats.isDirectory()) {
      const result = await shell.openPath(targetPath)
      if (result) {
        return { success: false, message: result }
      }
      return { success: true }
    }

    shell.showItemInFolder(targetPath)
    return { success: true }
  } catch (error) {
    return { success: false, message: error.message }
  }
})

ipcMain.handle('get-app-version', () => app.getVersion())
ipcMain.handle('get-app-path', () => app.getAppPath())
ipcMain.handle('quit-app', () => {
  isQuitting = true
  app.quit()
  return { success: true }
})
ipcMain.handle('get-window-bounds', () =>
  mainWindow && !mainWindow.isDestroyed() ? mainWindow.getBounds() : null
)

ipcMain.handle('toggle-always-on-top', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    isAlwaysOnTop = !isAlwaysOnTop
    mainWindow.setAlwaysOnTop(isAlwaysOnTop)
    tray?.setContextMenu(buildTrayMenu())
    return isAlwaysOnTop
  }
  return false
})

ipcMain.handle('is-always-on-top', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    return mainWindow.isAlwaysOnTop()
  }
  return isAlwaysOnTop
})

ipcMain.on('hide-window', () => {
  if (mainWindow) {
    mainWindow.hide()
  }
})

ipcMain.on('set-ignore-mouse-events', (event, ignore) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setIgnoreMouseEvents(Boolean(ignore))
  }
})

ipcMain.on('minimize-window', () => {
  mainWindow?.minimize()
})

ipcMain.on('close-window', () => {
  mainWindow?.hide()
})

ipcMain.on('move-window', (event, { x, y }) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setPosition(x, y)
  }
})
