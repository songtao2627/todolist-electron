"use strict";
const { contextBridge, ipcRenderer } = require("electron");
const electronAPI = {
  saveData: (data) => ipcRenderer.invoke("save-data", data),
  loadData: () => ipcRenderer.invoke("load-data"),
  getStorageInfo: () => ipcRenderer.invoke("get-storage-info"),
  openPath: (targetPath) => ipcRenderer.invoke("open-path", targetPath),
  showSaveDialog: (options) => ipcRenderer.invoke("show-save-dialog", options),
  showOpenDialog: (options) => ipcRenderer.invoke("show-open-dialog", options),
  getAppVersion: () => ipcRenderer.invoke("get-app-version"),
  getAppPath: () => ipcRenderer.invoke("get-app-path"),
  quitApp: () => ipcRenderer.invoke("quit-app"),
  minimizeWindow: () => ipcRenderer.send("minimize-window"),
  closeWindow: () => ipcRenderer.send("close-window"),
  hideWindow: () => ipcRenderer.send("hide-window"),
  setIgnoreMouseEvents: (ignore) => ipcRenderer.send("set-ignore-mouse-events", ignore),
  getWindowBounds: () => ipcRenderer.invoke("get-window-bounds"),
  moveWindow: (bounds) => ipcRenderer.send("move-window", bounds),
  toggleAlwaysOnTop: () => ipcRenderer.invoke("toggle-always-on-top"),
  isAlwaysOnTop: () => ipcRenderer.invoke("is-always-on-top"),
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel)
};
contextBridge.exposeInMainWorld("electronAPI", electronAPI);
