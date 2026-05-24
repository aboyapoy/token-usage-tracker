# Claude Token Usage Tracker

> 一个用于追踪 Claude Code token 使用情况的 VS Code 扩展，支持日/周/年统计和实时状态栏显示。

## 功能特性

- 📊 **多维度统计** - 支持今日、本周、本年、总计四种统计视图
- 📈 **可视化图表** - 内置柱状图展示每日/每月用量分布
- 🔔 **状态栏实时显示** - 右下角状态栏实时显示今日 token 用量
- 📁 **自动监听** - 自动监听 `~/.claude/projects` 目录下的 JSONL 会话文件
- ⚡ **缓存优化** - 智能缓存机制，快速加载数据

## 截图

### 状态栏
右下角实时显示今日 token 用量，点击查看详情。

### 统计面板
侧边栏提供四种统计视图：
- **今日** - 当天的 token 使用明细
- **本周** - 本周总量 + 每日用量柱状图
- **本年** - 本年总量 + 每月用量柱状图
- **总计** - 按年份分组的总量统计

## 安装

### 方式一：从 VSIX 安装

1. 下载最新版本的 `.vsix` 文件
2. 在 VS Code 中按 `Ctrl+Shift+P` 打开命令面板
3. 输入 `Install from VSIX`
4. 选择下载的 `.vsix` 文件
5. 重新加载窗口

### 方式二：命令行安装

```bash
code --install-extension token-usage-tracker.vsix
```

## 配置

扩展默认监听以下路径：
```
C:\Users\dell\.claude\projects
```

如需修改路径，请编辑源码中的 `src/utils/pathUtils.ts`：

```typescript
export function getClaudeProjectsPath(): string {
  return 'C:\\Users\\YourUsername\\.claude\\projects';
}
```

然后重新编译：
```bash
npm install
npm run compile
```

## 使用方法

安装并重新加载窗口后：

1. **状态栏**：右下角会显示今日 token 用量
2. **侧边栏**：点击活动栏的 Token Usage 图标查看详细统计
3. **切换视图**：使用侧边栏顶部的按钮切换不同统计视图

## 开发

### 环境要求

- Node.js 18+
- TypeScript 5+
- VS Code 1.80.0+

### 构建步骤

```bash
# 安装依赖
npm install

# 编译 TypeScript
npm run compile

# 监听模式（开发时使用）
npm run watch

# 打包成 VSIX
npm install -g vsce
vsce package
```

## 项目结构

```
token-usage-tracker/
├── src/
│   ├── controller/       # 控制器（状态栏、视图）
│   ├── parser/          # JSONL 解析器
│   ├── service/         # 业务逻辑服务
│   ├── utils/           # 工具函数
│   └── watcher/         # 文件监听器
├── out/                 # 编译输出
├── resources/           # 资源文件（图标等）
├── package.json         # 扩展清单
└── tsconfig.json        # TypeScript 配置
```

## 数据来源

扩展读取 Claude Code 生成的 JSONL 会话文件，位于：
```
~/.claude/projects/<项目名>/<会话ID>.jsonl
```

每次对话都会在 JSONL 文件中记录 token 使用情况，扩展自动解析并汇总这些数据。

## 统计说明

### Token 类型

- **Input** - 输入 token（提示词）
- **Output** - 输出 token（回复内容）
- **Cache Read** - 缓存读取 token（提示词缓存命中）
- **总计** - 以上三者之和

### 时间范围

- **今日** - 从 00:00:00 开始到当前时间
- **本周** - 从周一 00:00:00 开始到当前时间
- **本年** - 从 1 月 1 日 00:00:00 开始到当前时间

## 常见问题

### Q: 状态栏不显示？
A: 请确保：
1. 已重新加载 VS Code 窗口
2. `~/.claude/projects` 目录存在且有 JSONL 文件
3. 路径配置正确

### Q: 数据显示 NaN？
A: 这通常是 JSONL 文件格式问题，确保 Claude Code 正常生成了会话文件。

### Q: 如何重置缓存？
A: 扩展会自动管理缓存，重启 VS Code 即可清除。

## 许可证

MIT

## 贡献

欢迎提交 Issue 和 Pull Request！

---

**Made with ❤️ for Claude Code users**
