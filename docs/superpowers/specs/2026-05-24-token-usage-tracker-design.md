# Claude Token 统计 VSCode 扩展设计文档

**日期**: 2026-05-24
**状态**: 设计阶段
**作者**: Claude
**类型**: VSCode 扩展

---

## 1. 概述

### 1.1 目标
开发一个轻量级 VSCode 扩展，用于统计 Claude Code 的 token 使用量。扩展读取 `~/.claude/projects/` 下的会话 JSONL 文件，提供今日/本周/本年/总用量四个统计视图。

### 1.2 核心原则
- **轻量化**: 单条缓存，按需计算，即时释放
- **实时性**: 今日用量随对话实时更新
- **准确性**: 基于官方会话文件，精确计算
- **非侵入**: 不修改任何文件，只读操作

---

## 2. 功能需求

### 2.1 四个统计版块

| 版块 | 时间范围 | 计算时机 | 更新方式 |
|------|---------|---------|---------|
| 今日 | 今天 00:00 至今 | 启动时 + 实时 | 文件变化触发 |
| 本周 | 本周一至今 | 按需 | 点击时计算 |
| 本年 | 本年 1月1日至今 | 按需 | 点击时计算 |
| 总用量 | 按年份分组 | 按需 | 点击时计算 |

### 2.2 UI 布局
- **状态栏**: 常驻显示今日 token 数
- **侧边栏视图**: 四个按钮切换，显示详细统计

---

## 3. 架构设计

### 3.1 系统架构图

```
┌─────────────────────────────────────────────────────────────┐
│                       VSCode 扩展                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────┐         ┌──────────────┐                  │
│  │StatusBarItem│         │UsageTreeView  │                  │
│  │(状态栏显示)  │         │(侧边栏视图)   │                  │
│  └──────┬──────┘         └──────┬───────┘                  │
│         │                       │                           │
│         └───────────┬───────────┘                           │
│                     ↓                                       │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              TokenUsageService                        │   │
│  │  ┌─────────────────────────────────────────────────┐ │   │
│  │  │  • getTodayUsage()      → 实时更新               │ │   │
│  │  │  • getWeekUsage()      → 按需计算               │ │   │
│  │  │  • getYearUsage()      → 按需计算               │ │   │
│  │  │  • getTotalUsage()     → 按需计算 + 缓存        │ │   │
│  │  └─────────────────────────────────────────────────┘ │   │
│  └─────────────────────────────────────────────────────┘   │
│                     │                                       │
│         ┌───────────┴───────────┐                           │
│         ↓                       ↓                           │
│  ┌──────────────┐      ┌──────────────┐                    │
│  │SingleCache   │      │SessionWatcher│                    │
│  │(单条缓存)     │      │(文件监听)     │                    │
│  └──────────────┘      └──────────────┘                    │
│         │                       │                           │
│         └───────────┬───────────┘                           │
│                     ↓                                       │
│         ~/.claude/projects/**/*.jsonl                       │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 核心组件

| 组件 | 职责 |
|------|------|
| `TokenUsageService` | 统一服务入口，处理解析、聚合、缓存 |
| `SingleCache` | 单条缓存，存储当前查看的时间范围数据 |
| `SessionWatcher` | 监听当前项目 JSONL 文件变化 |
| `StatusBarController` | 状态栏显示控制 |
| `UsageViewProvider` | 侧边栏树形视图提供者 |

---

## 4. 数据处理

### 4.1 数据源
- **位置**: `~/.claude/projects/<项目名>/<sessionId>.jsonl`
- **格式**: JSONL (每行一个 JSON 对象)
- **关键字段**:
  - `type: "assistant"` — 仅统计助手响应
  - `timestamp` — 时间戳，用于时间范围判断
  - `message.usage` — token 使用数据

### 4.2 Usage 数据结构
```typescript
interface Usage {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens: number;
  cache_read_input_tokens: number;
}
```

### 4.3 时间计算逻辑
```typescript
today:   startOfDay(now)
week:    startOfWeek(now, { weekStartsOn: 1 })  // 周一
year:    startOfYear(now)
allTime: 按 timestamp 分组到各年
```

---

## 5. 实时更新机制

### 5.1 今日用量实时更新流程

```
API 响应 → JSONL 文件追加新行
    ↓
SessionWatcher 检测变化
    ↓
debounce(500ms) 防抖
    ↓
增量解析 (读取新增行)
    ↓
更新 SingleCache
    ↓
更新状态栏显示
```

### 5.2 增量解析
- 记录每个文件的 `lastReadPosition`
- 只读取新增的 JSONL 行
- 提取 `type: "assistant"` 的 `usage` 数据

---

## 6. 总用量计算策略

### 6.1 缓存机制

**缓存文件**: `~/.claude/token-usage-cache.json`

```typescript
interface CacheData {
  version: string;
  lastUpdated: number;
  processedFiles: string[];
  yearlyUsage: YearlyUsage[];
}
```

### 6.2 更新策略

| 场景 | 策略 |
|------|------|
| 无缓存 | 全量计算 |
| 缓存有效 | 直接返回 |
| 少量新文件 (≤5) | 增量更新 |
| 大量新文件 (>5) | 全量重算 |

### 6.3 性能指标

| 指标 | 目标 |
|------|------|
| 首次计算 | 1-3 秒 |
| 缓存命中 | < 50ms |
| 增量更新 | 200-500ms |
| 内存占用 | < 10MB |

---

## 7. 轻量化措施

| 措施 | 说明 |
|------|------|
| 单条缓存 | 只缓存当前查看的时间范围 |
| 按需计算 | 不预计算，点击时触发 |
| 惰性启动 | 激活时不计算，首次显示时计算 |
| 流式读取 | 逐行解析，避免内存爆炸 |
| 即时释放 | 切换视图时清除旧缓存 |
| 无持久化 | 不写文件（总用量缓存除外） |

---

## 8. UI 设计

### 8.1 状态栏
```
🤖 今日: 123,456 tokens
```

### 8.2 侧边栏视图
```
┌─────────────────────────────────────┐
│  [今日] [本周] [本年] [总用量]       │
├─────────────────────────────────────┤
│  📊 Token 统计                       │
│                                     │
│  Input:      123,456                │
│  Output:     45,678                 │
│  Cache Read: 23,456                 │
│  ─────────────────────────────────  │
│  总计:       192,590 tokens         │
└─────────────────────────────────────┘
```

### 8.3 总用量视图
```
┌─────────────────────────────────────┐
│  📊 总用量                           │
├─────────────────────────────────────┤
│  2024年                              │
│    Input:  xxx,xxx                  │
│    Output: xxx,xxx                  │
│    总计:   xxx,xxx tokens           │
├─────────────────────────────────────┤
│  2025年                              │
│    Input:  xxx,xxx                  │
│    Output: xxx,xxx                  │
│    总计:   xxx,xxx tokens           │
├─────────────────────────────────────┤
│  2026年 (当前)                       │
│    Input:  xxx,xxx                  │
│    Output: xxx,xxx                  │
│    总计:   xxx,xxx tokens           │
└─────────────────────────────────────┘
```

---

## 9. 技术栈

| 类别 | 技术 |
|------|------|
| 语言 | TypeScript |
| 框架 | VSCode Extension API |
| 测试 | VSCode Test Framework |
| 发布 | Visual Studio Marketplace |

---

## 10. 依赖项

```json
{
  "dependencies": {
    "vscode": "^1.80.0"
  },
  "devDependencies": {
    "@types/vscode": "^1.80.0",
    "@types/node": "^20.x",
    "typescript": "^5.x"
  }
}
```

---

## 11. 文件结构

```
token-usage-tracker/
├── src/
│   ├── extension.ts           # 扩展入口
│   ├── service/
│   │   └── tokenUsageService.ts
│   ├── watcher/
│   │   └── sessionWatcher.ts
│   ├── cache/
│   │   └── singleCache.ts
│   ├── parser/
│   │   └── jsonlParser.ts
│   ├── view/
│   │   ├── statusBarController.ts
│   │   └── usageViewProvider.ts
│   └── types/
│       └── index.ts
├── package.json
├── tsconfig.json
└── README.md
```

---

## 12. 实施计划

详见后续实施计划文档。

---

## 13. 风险与限制

| 风险 | 缓解措施 |
|------|---------|
| Claude Code 会话格式变化 | 紧跟官方更新，版本检测 |
| 大文件解析性能 | 流式读取，增量更新 |
| 跨平台路径问题 | 统一使用 path 模块 |
| 缓存文件损坏 | 异常处理，降级到全量计算 |
