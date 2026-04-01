# 代码质量修复 TODO

> 创建日期: 2026-03-21  
> 详细报告: `CODE_QUALITY_REPORT.md`

---

## 🔴 P0 - 立即修复

- [x] **IPC安全**: 验证 `show-save-dialog`/`show-open-dialog` 选项 (`src/main.js:193-201`)
- [x] **异步IO**: 替换 `fs.writeFileSync/readFileSync` 为 `fs.promises` (`src/main.js:156-190`)
- [x] **移除DevTools**: 生产环境禁用 `openDevTools` (`src/main.js:122-124`) ✅ 已修复 2026-03-21

---

## 🟠 P1 - 本周修复

- [ ] **错误处理**: 所有IPC处理器添加try-catch (`src/main.js:168-221`)
- [ ] **边界检查**: `move-window` 添加屏幕边界限制 (`src/main.js:217-219`)
- [ ] **内存泄漏**: 拖拽事件监听器去重 (`src/app.js:195-196`)
- [ ] **CSP加固**: 移除 `'unsafe-inline'` (考虑nonce/hash)
- [x] **关闭按钮**: 添加视觉反馈和通知 (`src/app.js:141-167`) ✅ 已修复 2026-03-21
- [x] **按钮覆盖修复**: 移除page-header的overflow:hidden，添加z-index (`src/styles.css:210,253-254,268-270`) ✅ 已修复 2026-03-21

---

## 🟡 P2 - 本月完成

- [ ] **重构TodoApp**: 提取 WindowController、DragController
- [ ] **DOM优化**: 使用 DocumentFragment 批量更新
- [ ] **TypeScript**: 逐步迁移，先从 utils 开始

---

## 🟢 P3 - 有空优化

- [ ] **常量提取**: 魔法数字 → 命名常量
- [ ] **UUID**: `Math.random()` → `crypto.randomUUID()`
- [ ] **测试**: 为 store/utils 添加单元测试

---

## ✅ 已确认的优点

- Electron安全配置正确
- XSS防护实现
- 模块化结构清晰
- 数据导入验证完整
- CSP基础配置

---

## 📊 进度

```
[P0] ████████████████████ 3/3 ✅
[P1] ████████████████░░░░ 3/7  (伪元素覆盖修复)
[P2] ████████████░░░░░░░░ 0/3
[P3] ████████████░░░░░░░░ 0/3
─────────────────────────────
总计: 6/16 (37%)
```

---

_下次查看: 2026-03-28_
