# TodoList Electron 应用 React 迁移计划

## 概述

本文档详细描述了将 TodoList Electron 应用从原生 HTML/CSS/JS 迁移到 React + Vite 的完整计划。迁移目标是提升代码可维护性和开发效率，同时保持现有功能和用户体验。

## 当前架构分析

### 技术栈

- **前端**: 原生 HTML + CSS + JavaScript (ES6 模块)
- **桌面**: Electron 桌面框架
- **状态管理**: 自定义 TodoStore 类
- **样式**: CSS 设计令牌 + 玻璃拟态风格
- **构建**: Electron Builder

### 现有组件结构

```
src/
├── app.js              # TodoApp 主类，应用入口
├── index.html          # HTML 结构
├── styles.css          # CSS 样式（1600+ 行）
├── main.js             # Electron 主进程
├── preload.js          # Electron preload 脚本
├── store/
│   └── todoStore.js    # TodoStore 状态管理类
├── ui/
│   ├── todoList.js     # 任务列表组件
│   ├── dialog.js       # 对话框组件
│   ├── taskDetailPanel.js # 任务详情面板
│   ├── settingsPanel.js   # 设置面板
│   └── screenManager.js   # 屏幕管理器
└── utils/
    ├── helpers.js      # 工具函数
    ├── notify.js       # 通知系统
    └── theme.js        # 主题管理
```

### 数据流分析

1. **数据加载**: Electron 主进程 → preload → TodoStore → UI 组件
2. **数据保存**: UI 交互 → TodoStore → Electron IPC → 文件系统
3. **状态更新**: 用户操作 → TodoStore 更新 → 重新渲染

### 组件依赖关系（探索代理分析）

```
                         ┌─────────────────────────────────────────────┐
                         │                 TodoApp                      │
                         │              (src/app.js)                    │
                         │  - Orchestrates all components              │
                         │  - Handles global events                    │
                         │  - Manages filter state                     │
                         └──────────────────┬──────────────────────────┘
                                            │
           ┌────────────────────────────────┼────────────────────────────────┐
           │                                │                                │
           ▼                                ▼                                ▼
┌─────────────────────┐    ┌─────────────────────┐    ┌─────────────────────┐
│      TodoList       │    │       Dialog        │    │   TaskDetailPanel   │
│   (todoList.js)     │    │    (dialog.js)      │    │ (taskDetailPanel.js)│
│                     │    │                     │    │                     │
│ - Renders task list │    │ - editTask()       │    │ - open()            │
│ - Handles task      │    │ - deleteTask()     │    │ - openForNewTask()  │
│   interactions      │    │ - clearCompleted() │    │ - saveChanges()     │
│ - Delegates to     │    │ - showDialog()     │    │ - deleteTask()      │
│   parent callbacks  │    └──────────┬──────────┘    │ - Uses ScreenManager│
└─────────┬───────────┘               │                └──────────┬──────────┘
          │                            │                                │
          │                    ┌───────┴───────┐                       │
          │                    │   todoStore   │                       │
          └───────────────────▶│(todoStore.js) │◀──────────────────────┘
                               │               │
                               │ - tasks[]     │
                               │ - CRUD ops    │
                               │ - filtering    │
                               │ - persistence │
                               └───────────────┘
                                        │
                                        │ (shares store reference)
                                        ▼
┌─────────────────────┐    ┌─────────────────────┐    ┌─────────────────────┐
│   SettingsPanel    │    │   ScreenManager    │    │      Utilities      │
│ (settingsPanel.js)  │    │  (screenManager.js)│    │  (theme, helpers,  │
│                     │    │                     │    │   notify)          │
│ - open/close        │    │ - open(panel)      │    │                     │
│ - renderList()      │    │ - close(panel)     │    │ - theme.js         │
│ - copyPath()        │    └─────────────────────┘    │ - helpers.js       │
│ - openPath()        │                                  │ - notify.js        │
│ - quitApp()         │                                  └─────────────────────┘
└─────────────────────┘
```

### Electron IPC 接口（探索代理分析）

**Preload API**（window.electronAPI）- 18 个暴露的方法：

```javascript
{
  // 数据持久化
  saveData(data) → Promise,      // IPC: 'save-data'
  loadData() → Promise,          // IPC: 'load-data'

  // 存储信息
  getStorageInfo() → Promise,    // IPC: 'get-storage-info'
  openPath(path) → Promise,      // IPC: 'open-path'

  // 对话框
  showSaveDialog(options),       // IPC: 'show-save-dialog'
  showOpenDialog(options),       // IPC: 'show-open-dialog'

  // 窗口控制
  hideWindow(),                  // IPC: 'hide-window'
  minimizeWindow(),              // IPC: 'minimize-window'
  closeWindow(),                 // IPC: 'close-window'
  toggleAlwaysOnTop() → Promise, // IPC: 'toggle-always-on-top'
  isAlwaysOnTop() → Promise,     // IPC: 'is-always-on-top'
  getWindowBounds() → Promise,   // IPC: 'get-window-bounds'
  moveWindow({x, y}),            // IPC: 'move-window'

  // 系统
  quitApp() → Promise,           // IPC: 'quit-app'
  getAppVersion(),               // IPC: 'get-app-version'
  getAppPath(),                  // IPC: 'get-app-path'
  setIgnoreMouseEvents(bool)     // IPC: 'set-ignore-mouse-events'
}
```

### 事件处理分析（探索代理分析）

| 事件源          | 事件类型               | 处理器                                   | 操作               |
| --------------- | ---------------------- | ---------------------------------------- | ------------------ |
| `document`      | `keydown` (Ctrl+Enter) | `app.js`                                 | 打开新建任务面板   |
| `document`      | `keydown` (Escape)     | `taskDetailPanel.js`, `settingsPanel.js` | 关闭面板           |
| `document`      | `click`                | `app.js` (筛选按钮)                      | 设置筛选条件       |
| `document`      | `click`                | `app.js` (addTaskBtn)                    | 打开新建任务表单   |
| `document`      | `click`                | `app.js` (settingsBtn)                   | 打开设置           |
| `document`      | `click`                | `app.js` (pinBtn)                        | 切换窗口置顶       |
| `document`      | `click`                | `app.js` (closeBtn)                      | 隐藏到托盘         |
| `.taskList`     | `click`                | `todoList.js`                            | 切换/编辑/删除任务 |
| `document`      | `click` (面板外部)     | `taskDetailPanel.js`                     | 关闭面板           |
| `themeSelect`   | `change`               | `app.js`                                 | 切换主题           |
| Window          | `load`                 | `app.js`                                 | 初始化应用         |
| `.app-titlebar` | `mousedown`            | `app.js` (拖拽)                          | 开始窗口拖拽       |

### 关键路径分析（必须保持相同功能）

1. **数据持久性**：
   - 启动时从 Electron 文件加载（回退到 localStorage）
   - 保存触发 localStorage + IPC
   - 主进程中的备份策略

2. **窗口管理**：
   - 无边框窗口，带自定义标题栏
   - 始终置顶切换
   - 关闭时隐藏到托盘
   - 通过 electronAPI 拖动窗口

3. **主题系统**：
   - 系统/浅色/深色模式
   - 持久化到 localStorage
   - `<html>` 上的 CSS 类 `.dark`

4. **屏幕转换**：
   - 主屏幕 ↔ 次要屏幕（任务详情、设置）
   - 通过 ScreenManager 实现滑动动画

5. **通知系统**：
   - 带类型变体的 Toast 通知
   - 3 秒后自动消失

## 目标架构设计

### 技术栈升级

- **前端**: React 18 + Vite 5
- **状态管理**: React Context + useReducer
- **样式**: CSS 模块 + 现有设计令牌
- **构建**: Vite + Electron Builder
- **类型**: TypeScript（可选但推荐）

### 组件结构设计

```
App (根组件)
├── Header
│   ├── TitleBar (品牌标题 + 主题选择)
│   └── WindowControls (置顶、关闭按钮)
├── MainContent
│   ├── TaskListCard
│   │   ├── TaskListHeader
│   │   ├── FilterBar (筛选按钮组)
│   │   ├── TaskList (任务列表)
│   │   │   └── TaskItem (多个)
│   │   └── EmptyState
│   └── StatsCard
│       └── StatsGrid
├── TaskDetailPanel (滑出面板)
├── SettingsPanel (设置面板)
└── Dialog (模态对话框)
```

### 状态管理设计

```typescript
// 状态结构
interface AppState {
  tasks: Task[]
  currentFilter: FilterType
  theme: ThemeMode
  isDetailPanelOpen: boolean
  currentTaskId: string | null
  isSettingsOpen: boolean
  isLoading: boolean
}

// Actions
type AppAction =
  | { type: 'ADD_TASK'; payload: { content: string; priority: Priority } }
  | { type: 'UPDATE_TASK'; payload: { id: string; updates: Partial<Task> } }
  | { type: 'DELETE_TASK'; payload: { id: string } }
  | { type: 'TOGGLE_TASK'; payload: { id: string } }
  | { type: 'SET_FILTER'; payload: FilterType }
  | { type: 'SET_THEME'; payload: ThemeMode }
  | { type: 'OPEN_DETAIL_PANEL'; payload?: { taskId?: string } }
  | { type: 'CLOSE_DETAIL_PANEL' }
```

## 分阶段迁移计划

### 阶段 1: 环境设置与基础架构 (1-2 天)

**目标**: 创建 React + Vite 环境，保持 Electron 主进程不变

**任务清单**:

1. 创建新的 `src/renderer/` 目录结构
2. 设置 Vite + React + Electron 开发环境
3. 配置 TypeScript（可选但推荐）
4. 创建基础组件框架（`App.jsx`、`main.jsx`）
5. 迁移 CSS 设计令牌到 React 项目
6. 验证 Electron IPC 通信正常工作

**验证标准**:

- `npm run dev` 能启动开发服务器
- Electron 能加载 React 应用
- 基本样式显示正确

### 阶段 2: 状态管理迁移 (2-3 天)

**目标**: 将 TodoStore 迁移到 React Context + useReducer

**任务清单**:

1. 创建 `AppContext` 和 `appReducer`
2. 迁移 TodoStore 逻辑到 reducer
3. 实现异步操作（数据加载/保存）
4. 连接 Electron IPC 到 Context
5. 创建自定义 hooks（`useTasks`、`useTheme` 等）

**验证标准**:

- 任务 CRUD 操作正常
- 数据持久化到文件系统
- localStorage 兜底机制工作

### 阶段 3: 核心 UI 组件迁移 (3-5 天)

**目标**: 逐步迁移 UI 组件，保持功能完整

**迁移顺序**（探索代理分析 - 按依赖关系和复杂度）:

**阶段 3A: 基础组件**

1. **TodoStore** - 核心状态管理（可转换为 React hook）
   - 保持相同的 API，只是从类转换为函数式
   - 测试数据持久化正常工作

2. **Utilities** (theme.js, helpers.js, notify.js)
   - 纯函数 - 容易转换

**阶段 3B: 核心 UI 组件** 3. **TodoList** - 任务渲染

- 从类转换为函数式组件
- 保持回调 props 用于操作

4. **Dialog** - 模态系统
   - 转换为 React Portal 或基于状态的实现

**阶段 3C: 面板组件** 5. **TaskDetailPanel** - 任务创建/编辑表单

- 更复杂的表单处理
- 使用 React 状态处理表单值

6. **ScreenManager** - 屏幕导航
   - 替换为 React Router 或简单的状态管理

7. **SettingsPanel** - 设置界面
   - 异步 IPC 调用到 Electron

**阶段 3D: 集成** 8. **App.js** - 主协调器

- 转换为 App 组件，使用 useEffect hooks
- 通过 useEffect 管理全局事件监听器

**每个组件的迁移任务**:

- 创建 React 组件
- 迁移样式到 CSS 模块
- 连接 Context 状态
- 实现事件处理
- 单元测试（可选）

**验证标准**:

- 每个组件单独测试通过
- 组件间通信正常
- 样式与原版一致

### 阶段 4: Electron 集成优化 (1-2 天)

**目标**: 优化 Electron 集成，提升开发体验

**任务清单**:

1. 更新 `preload.js` 暴露 React 需要的 API
2. 配置 Vite 插件支持 Electron
3. 设置开发模式热重载
4. 优化构建配置（生产环境）
5. 验证打包功能正常

**验证标准**:

- 开发模式热重载工作
- 生产构建成功
- Electron IPC 通信稳定

### 阶段 5: 测试与优化 (2-3 天)

**目标**: 全面测试，优化性能，准备发布

**任务清单**:

1. 端到端功能测试
2. 性能优化（懒加载、代码分割）
3. 错误边界和异常处理
4. 文档更新
5. 打包配置优化
6. 迁移指南文档

**验证标准**:

- 所有功能正常工作
- 性能不低于原版本
- 打包文件大小合理

## 依赖管理

### 新增依赖

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.0.0",
    "vite": "^5.0.0",
    "electron": "^41.0.0",
    "electron-builder": "^26.8.1",
    "typescript": "^5.0.0",
    "@types/react": "^18.0.0",
    "@types/react-dom": "^18.0.0"
  }
}
```

### 保留依赖

- `uuid`: 继续用于任务 ID 生成

## 风险评估与缓解措施

### 高风险项目

1. **数据迁移风险** - 缓解：保持现有数据格式，实现数据验证
2. **Electron IPC 兼容性** - 缓解：保持 preload.js 接口不变
3. **状态管理复杂性** - 缓解：从简单状态开始，逐步增加

### 中风险项目

4. **样式兼容性** - 缓解：保持现有 CSS 文件，使用 CSS 模块
5. **性能回归** - 缓解：实现性能基准测试，使用 React.memo
6. **开发体验** - 缓解：提供详细文档，创建自动化脚本

### 应急计划

- 保留在阶段 2 的可运行版本
- 回滚到原生 HTML/CSS/JS 版本
- 分析失败原因，调整计划

## 时间估算

| 阶段     | 工作日      | 依赖   | 风险等级 |
| -------- | ----------- | ------ | -------- |
| 阶段 1   | 1-2 天      | 无     | 低       |
| 阶段 2   | 2-3 天      | 阶段 1 | 中       |
| 阶段 3   | 3-5 天      | 阶段 2 | 高       |
| 阶段 4   | 1-2 天      | 阶段 3 | 中       |
| 阶段 5   | 2-3 天      | 阶段 4 | 低       |
| **总计** | **9-15 天** | -      | -        |

## 成功标准

### 功能完整性

- [ ] 所有现有功能正常工作
- [ ] 数据迁移无丢失
- [ ] Electron IPC 通信正常

### 性能指标

- [ ] 启动时间不超过原版本
- [ ] 内存使用量增加不超过 20%
- [ ] 打包大小增加不超过 50%

### 开发体验

- [ ] 热重载正常工作
- [ ] 构建时间合理
- [ ] 开发工具链完整

## 后续步骤

1. **立即开始**: 阶段 1 环境设置
2. **每日检查**: 每日进度同步
3. **阶段评审**: 每个阶段完成后进行评审
4. **持续集成**: 设置 CI/CD 流程

## 附录

### 现有组件映射表

| 原组件          | React 组件       | 复杂度 | 优先级 |
| --------------- | ---------------- | ------ | ------ |
| TodoApp         | App              | 高     | 1      |
| TodoList        | TaskList         | 中     | 3      |
| TaskItem        | TaskItem         | 中     | 4      |
| Dialog          | Dialog           | 中     | 6      |
| TaskDetailPanel | TaskDetailPanel  | 高     | 5      |
| SettingsPanel   | SettingsPanel    | 低     | 8      |
| ScreenManager   | useScreenManager | 低     | 2      |

### CSS 类使用矩阵（探索代理分析）

| 组件             | CSS 类                                                                                                                                                                                                          |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **容器**         | `.container`, `.screen-open`                                                                                                                                                                                    |
| **标题栏**       | `.app-titlebar`, `.title-row`, `.window-controls`, `.pin-btn`, `.win-btn`, `.theme-select-header`                                                                                                               |
| **任务列表**     | `.task-list-card`, `.task-list-header`, `.task-list-title`, `.task-count`, `.task-list`, `.task-item`, `.task-checkbox`, `.task-content`, `.task-priority`, `.task-actions`, `.task-action-btn`, `.empty-state` |
| **对话框**       | `.dialog-overlay`, `.dialog-content`, `.dialog-buttons`, `.dialog-title`, `.dialog-form`, `.dialog-icon-container`, `.text-center`                                                                              |
| **任务详情面板** | `.task-detail-panel`, `.secondary-screen`, `.detail-form-shell`, `.detail-card`, `.detail-textarea`, `.detail-select`, `.detail-checkbox`, `.detail-info`, `.detail-actions`                                    |
| **设置面板**     | `.settings-section`, `.settings-card`, `.settings-list`, `.settings-item`, `.settings-path`, `.settings-hint`                                                                                                   |
| **统计**         | `.stats-card`, `.stats-grid`, `.stat-item`, `.stat-value`, `.stat-label`                                                                                                                                        |
| **按钮**         | `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-ghost`, `.filter-btn`, `.btn-add-task`                                                                                                           |
| **表单**         | `.glass-input`, `.glass-select`, `.form-group`, `.form-label`                                                                                                                                                   |
| **通知**         | `.notification`, `.notification.success`, `.notification.error`, `.notification.warning`, `.notification.info`                                                                                                  |

### CSS 设计令牌

**颜色**：

- `--brand-primary`, `--brand-secondary` - 品牌色
- `--color-success/error/warning` - 状态色
- `--priority-low/medium/high-bg/color/border` - 优先级色

**玻璃拟态**：

- `--bg-app`, `--bg-bento-card` - 背景色
- `--glass-blur`, `--glass-border` - 玻璃效果
- `--shadow-bento`, `--shadow-float` - 阴影

**间距**：

- `--space-xs` 到 `--space-xl` - 间距规范

**动画**：

- `--transition-spring/smooth/fast` - 过渡效果

### 第三方依赖

**package.json**:

```json
{
  "dependencies": {
    "uuid": "^9.0.0" // 用于任务 ID 生成（可选）
  },
  "devDependencies": {
    "electron": "^41.0.0",
    "electron-builder": "^26.8.1",
    "eslint": "^10.1.0",
    "prettier": "^3.8.1"
  }
}
```

**注意**：代码库当前**没有**使用 `uuid` 包 - 它使用 `${Date.now()}-${Math.random()}` 模式生成 ID（todoStore.js 第156行）。

---

**文档版本**: 1.1  
**创建时间**: 2026-03-23  
**作者**: Sisyphus  
**状态**: 待审核  
**更新**: 整合探索代理分析结果
