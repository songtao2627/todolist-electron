# TodoList 中文版 - Electron应用

一个简洁高效的中文待办事项管理工具，基于Electron框架开发。

## 功能特性

- ✅ 添加、编辑、删除任务
- ✅ 任务优先级设置（低、中、高）
- ✅ 任务状态切换（完成/未完成）
- ✅ 任务过滤（全部、未完成、已完成、高优先级）
- ✅ 数据统计（总任务数、已完成数、进行中数、高优先级数）
- ✅ 数据持久化（localStorage + 文件存储）
- ✅ 导出/导入JSON数据
- ✅ 清除已完成任务
- ✅ 响应式设计，适配移动端和桌面端
- ✅ 中文界面

## 技术栈

- **框架**: Electron 28
- **前端**: HTML5 + CSS3 + JavaScript
- **样式**: Tailwind CSS + 自定义CSS（Glassmorphism风格）
- **字体**: Noto Sans SC（中文支持）
- **构建**: electron-builder

## 项目结构

```
todolist-electron/
├── main.js              # Electron主进程
├── preload.js           # 预加载脚本
├── package.json         # 项目配置
├── renderer/            # 渲染进程文件
│   ├── index.html       # 主页面
│   ├── styles.css       # 样式文件
│   └── app.js           # 应用逻辑
├── assets/              # 资源文件
│   ├── icon.png         # 应用图标
│   ├── icon.ico         # Windows图标
│   └── icon.icns        # macOS图标
└── design-system/       # 设计系统文件
    └── todolist中文版/
        └── MASTER.md    # 设计规范
```

## 安装与运行

### 前提条件

- Node.js 16+ 
- npm 或 yarn

### 安装步骤

1. 克隆或下载项目
2. 安装依赖：
   ```bash
   npm install
   ```

3. 启动应用：
   ```bash
   npm start
   ```

### Windows用户

可以直接双击运行 `start.bat` 文件。

## 构建与打包

### 构建Windows版本
```bash
npm run build:win
```

### 构建macOS版本
```bash
npm run build:mac
```

### 构建Linux版本
```bash
npm run build:linux
```

### 构建所有平台
```bash
npm run build
```

构建输出在 `dist/` 目录。

## 设计系统

本项目使用了 `ui-ux-pro-max` skill 生成的设计系统：

- **风格**: Glassmorphism（毛玻璃效果）
- **主色调**: #0D9488（青绿色）
- **强调色**: #F97316（橙色）
- **字体**: Noto Sans SC
- **详细规范**: 查看 `design-system/todolist中文版/MASTER.md`

## 使用说明

1. **添加任务**: 在输入框中输入任务内容，选择优先级，点击"添加任务"
2. **完成任务**: 点击任务左侧的复选框
3. **编辑任务**: 点击任务右侧的编辑按钮（✏️）
4. **删除任务**: 点击任务右侧的删除按钮（🗑️）
5. **过滤任务**: 使用顶部的过滤按钮查看不同类型的任务
6. **数据管理**: 使用底部按钮导出/导入数据或清除已完成任务

## 快捷键

- `Ctrl + Enter`: 快速添加任务（当焦点在输入框时）

## 开发说明

### 主进程 (main.js)
- 创建和管理应用窗口
- 处理IPC通信
- 文件系统操作（数据持久化）

### 渲染进程 (renderer/)
- `index.html`: 应用界面结构
- `styles.css`: 样式定义（遵循设计系统）
- `app.js`: 应用逻辑和交互

### 数据格式
任务数据结构：
```json
{
  "id": "1710898999999abc123",
  "content": "示例任务",
  "priority": "medium",
  "completed": false,
  "createdAt": "2026-03-20T23:23:19.999Z"
}
```

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request！

---

**开发**: Sisyphus AI Agent  
**版本**: 1.0.0