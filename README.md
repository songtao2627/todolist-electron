# TodoList 中文版

一个基于 Electron 的桌面待办事项应用，支持任务管理、数据导入导出，以及本地持久化存储。

## 功能

- 添加、编辑、删除任务
- 标记任务完成状态
- 设置优先级：`low`、`medium`、`high`
- 按全部、未完成、已完成、高优先级筛选
- 统计总任务数、已完成数、进行中数、高优先级数
- 导入和导出 JSON 数据
- 托盘驻留与窗口置顶
- 主题切换

## 开发

```bash
npm install
npm start
```

打包命令：

```bash
npm run build
npm run build:win
npm run build:mac
npm run build:linux
```

## 项目结构

```text
src/
  app.js              渲染进程应用入口
  index.html          界面结构
  main.js             Electron 主进程
  preload.js          安全桥接层
  store/todoStore.js  任务数据存储
  ui/                 界面组件
assets/               图标资源
```

## 数据持久化

应用使用“两层存储”：

- 主存储：Electron 主进程写入用户数据目录下的 JSON 文件
- 兜底缓存：渲染进程 `localStorage`

任务数据文件路径：

- Windows: `%APPDATA%/<product-name-or-app-id>/todolist-data.json`
- 备份文件：`todolist-data.backup.json`

实际目录由 Electron 的 `app.getPath('userData')` 决定，可在代码里查看 [`src/main.js`](d:/dev/person/todolist-electron/src/main.js)。

### 当前文件格式

```json
{
  "version": 1,
  "tasks": [
    {
      "id": "1710898999999-abc123",
      "content": "示例任务",
      "priority": "medium",
      "completed": false,
      "createdAt": "2026-03-20T23:23:19.999Z",
      "updatedAt": "2026-03-20T23:23:19.999Z"
    }
  ]
}
```

### 兼容策略

- 兼容旧版纯数组格式：`[ { ...task } ]`
- 启动时会先做数据迁移，再做字段规范化
- 缺失字段会补默认值，例如 `updatedAt`
- 下次保存时会自动升级为带 `version` 的新格式

### 写入保护

- 保存前会先备份旧文件
- 新数据先写入临时文件，再原子替换正式文件
- 正式文件读取失败时，会尝试从备份文件恢复
- 如果 Electron 文件层读取失败，应用仍尽量保留 `localStorage` 中的任务

## 升级与重装

只要安装后的应用继续使用同一个 Electron `appId`，并且用户数据目录没有被手动清理，以下场景通常都能保留数据：

- 应用升级
- 卸载后重装
- 覆盖安装新版本

当前项目的 `appId` 配置在 [`package.json`](d:/dev/person/todolist-electron/package.json)。

## 后续扩展

如果未来要升级数据结构：

1. 提升 `DATA_FILE_VERSION` / `DATA_SCHEMA_VERSION`
2. 在 [`src/main.js`](d:/dev/person/todolist-electron/src/main.js) 和 [`src/store/todoStore.js`](d:/dev/person/todolist-electron/src/store/todoStore.js) 中新增对应版本的迁移函数
3. 保持旧版本读取逻辑不删除，直到确认不再需要兼容

## 验证

本次持久化改动已通过以下检查：

```bash
npx eslint src/main.js src/store/todoStore.js
```

仓库级 `npm run lint` 目前会被已有的 [`antigravity-main-patched.js`](d:/dev/person/todolist-electron/antigravity-main-patched.js) 历史 lint 问题影响，这次没有修改那部分。
