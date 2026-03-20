const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

// 保持对window对象的全局引用，避免JavaScript对象被垃圾回收时窗口被自动关闭
let mainWindow;

// 创建主窗口
function createWindow() {
  // 创建浏览器窗口
  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    minWidth: 600,
    minHeight: 400,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js')
    },
    title: 'TodoList 中文版',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    show: false // 窗口创建后先不显示，等加载完成后再显示
  });

  // 加载应用的index.html文件
  mainWindow.loadFile('renderer/index.html');

  // 当窗口准备好显示时显示窗口
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // 当窗口被关闭时，取消引用window对象
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// 当Electron完成初始化并准备创建浏览器窗口时调用此方法
app.whenReady().then(() => {
  createWindow();

  // 在macOS上，当点击dock图标且没有其他窗口打开时，通常会重新创建一个窗口
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// 当所有窗口都关闭时退出应用，除了在macOS上，通常应用及其菜单栏会保持活跃状态
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC通信处理 - 用于主进程和渲染进程之间的通信

// 保存数据到文件
ipcMain.handle('save-data', async (event, data) => {
  try {
    const userDataPath = app.getPath('userData');
    const filePath = path.join(userDataPath, 'todolist-data.json');
    
    // 确保目录存在
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    // 写入数据
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return { success: true, message: '数据保存成功' };
  } catch (error) {
    console.error('保存数据失败:', error);
    return { success: false, message: '数据保存失败: ' + error.message };
  }
});

// 从文件加载数据
ipcMain.handle('load-data', async () => {
  try {
    const userDataPath = app.getPath('userData');
    const filePath = path.join(userDataPath, 'todolist-data.json');
    
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      return { success: true, data: JSON.parse(data) };
    } else {
      // 文件不存在，返回空数组
      return { success: true, data: [] };
    }
  } catch (error) {
    console.error('加载数据失败:', error);
    return { success: false, message: '数据加载失败: ' + error.message, data: [] };
  }
});

// 显示保存文件对话框
ipcMain.handle('show-save-dialog', async (event, options) => {
  const result = await dialog.showSaveDialog(mainWindow, options);
  return result;
});

// 显示打开文件对话框
ipcMain.handle('show-open-dialog', async (event, options) => {
  const result = await dialog.showOpenDialog(mainWindow, options);
  return result;
});

// 获取应用版本信息
ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

// 获取应用路径
ipcMain.handle('get-app-path', () => {
  return app.getAppPath();
});

// 最小化窗口
ipcMain.on('minimize-window', () => {
  if (mainWindow) {
    mainWindow.minimize();
  }
});

// 最大化/还原窗口
ipcMain.on('maximize-window', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

// 关闭窗口
ipcMain.on('close-window', () => {
  if (mainWindow) {
    mainWindow.close();
  }
});