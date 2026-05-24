import * as vscode from 'vscode';
import { getClaudeProjectsPath } from '../utils/pathUtils.js';
import { singleCache } from '../service/cacheService.js';

export class SessionWatcher {
  private disposables: vscode.Disposable[] = [];
  private debounceTimer: NodeJS.Timeout | undefined;

  constructor(private onDidChange: () => void) {}

  /** 启动监听所有项目的会话文件 */
  async startWatching(): Promise<void> {
    // 监听所有项目的 JSONL 文件 (使用绝对路径 glob)
    const projectsPath = getClaudeProjectsPath();
    // 使用字符串路径支持工作区外文件监听
    const globPattern = new vscode.RelativePattern(projectsPath, '**/*.jsonl');

    const watcher = vscode.workspace.createFileSystemWatcher(globPattern);

    this.disposables.push(
      watcher.onDidChange(() => this.onFileChanged()),
      watcher.onDidCreate(() => this.onFileChanged()),
      watcher.onDidDelete(() => this.onFileChanged())
    );

    this.disposables.push(watcher);
  }

  /** 文件变化处理 (带防抖) */
  private onFileChanged(): void {
    // 立即清除缓存，确保下次获取最新数据
    singleCache.clear();

    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.onDidChange();
    }, 100); // 减少防抖时间到 100ms
  }

  /** 停止监听 */
  dispose(): void {
    this.disposables.forEach(d => d.dispose());
    this.disposables = [];
    clearTimeout(this.debounceTimer);
  }
}
