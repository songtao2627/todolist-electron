// preload.js
// 这个脚本在渲染进程中运行，但在Node.js环境中有完全的访问权限
// 它用于安全地暴露Node.js功能给渲染进程

const { contextBridge, ipcRenderer } = require('electron');

// 暴露安全的API给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  // 数据存储相关
  saveData: (data) => ipcRenderer.invoke('save-data', data),
  loadData: () => ipcRenderer.invoke('load-data'),
  
  // 对话框相关
  showSaveDialog: (options) => ipcRenderer.invoke('show-save-dialog', options),
  showOpenDialog: (options) => ipcRenderer.invoke('show-open-dialog', options),
  
  // 应用信息相关
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  getAppPath: () => ipcRenderer.invoke('get-app-path'),
  
  // 窗口控制相关
  minimizeWindow: () => ipcRenderer.send('minimize-window'),
  maximizeWindow: () => ipcRenderer.send('maximize-window'),
  closeWindow: () => ipcRenderer.send('close-window'),
  
  // 监听来自主进程的事件
  onMainProcessMessage: (callback) => {
    ipcRenderer.on('main-process-message', (event, ...args) => callback(...args));
  },
  
  // 移除事件监听器
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  }
});

// 在页面加载时通知主进程
window.addEventListener('DOMContentLoaded', () => {
  // 可以在这里添加额外的初始化代码
  console.log('Electron preload script loaded');
});