import * as vscode from 'vscode';
import { tokenUsageService } from '../service/tokenUsageService.js';

export class StatusBarController {
  private statusBarItem: vscode.StatusBarItem;

  constructor() {
    this.statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100
    );
    this.statusBarItem.command = 'tokenUsage.showToday';
  }

  /** 更新状态栏显示 */
  async update(): Promise<void> {
    const stats = await tokenUsageService.getTodayUsage();

    const formatted = this.formatNumber(stats.totalTokens);
    this.statusBarItem.text = `$(database) 今日: ${formatted} tokens`;
    this.statusBarItem.tooltip = `Input: ${this.formatNumber(stats.inputTokens)}\nOutput: ${this.formatNumber(stats.outputTokens)}\nCache: ${this.formatNumber(stats.cacheReadTokens)}`;
    this.statusBarItem.show();
  }

  /** 格式化数字 (添加千分位) */
  private formatNumber(num: number): string {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /** 显示状态栏 */
  show(): void {
    this.statusBarItem.show();
  }

  /** 隐藏状态栏 */
  hide(): void {
    this.statusBarItem.hide();
  }

  /** 释放资源 */
  dispose(): void {
    this.statusBarItem.dispose();
  }
}
