import * as vscode from 'vscode';
import { EventEmitter, TreeItemCollapsibleState } from 'vscode';
import { tokenUsageService } from '../service/tokenUsageService.js';
import { YearlyUsage, DailyUsage, MonthlyUsage } from '../types.js';

/** 视图项类型 */
type ViewItem = UsageItem | YearItem | ChartItem;

/** 格式化数字 */
function formatNumber(num: number): string {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 创建简单的文本柱状图 */
function createBarChart(value: number, maxValue: number, maxWidth = 10): string {
  if (maxValue === 0) return '▫';
  const length = Math.min(maxWidth, Math.round((value / maxValue) * maxWidth));
  return '█'.repeat(length) + '▫'.repeat(maxWidth - length);
}

/** 使用统计项 */
class UsageItem extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly value: string,
    public readonly collapsibleState = TreeItemCollapsibleState.None
  ) {
    super(label, collapsibleState);
    this.description = value;
  }
}

/** 年份项 */
class YearItem extends vscode.TreeItem {
  constructor(
    public readonly year: number,
    public readonly stats: YearlyUsage,
    public readonly collapsibleState = TreeItemCollapsibleState.Collapsed
  ) {
    super(`${year}年`, collapsibleState);
    this.description = `${formatNumber(stats.totalTokens)} tokens`;
  }
}

/** 柱状图项 */
class ChartItem extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly chartLine: string,
    public readonly value: string,
    public readonly collapsibleState = TreeItemCollapsibleState.None
  ) {
    super(label, collapsibleState);
    this.description = `${chartLine} ${value}`;
  }
}

export class UsageViewProvider implements vscode.TreeDataProvider<ViewItem> {
  private _onDidChangeTreeData = new EventEmitter<ViewItem | undefined | void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private currentView: 'today' | 'week' | 'year' | 'total' = 'today';

  /** 切换视图 */
  async switchView(view: 'today' | 'week' | 'year' | 'total'): Promise<void> {
    this.currentView = view;
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: ViewItem): vscode.TreeItem {
    return element;
  }

  async getChildren(element?: ViewItem): Promise<ViewItem[]> {
    // 如果是年份项，返回详细数据
    if (element instanceof YearItem) {
      return [
        new UsageItem('Input', formatNumber(element.stats.inputTokens)),
        new UsageItem('Output', formatNumber(element.stats.outputTokens)),
        new UsageItem('Cache Read', formatNumber(element.stats.cacheReadTokens)),
        new UsageItem('总计', formatNumber(element.stats.totalTokens))
      ];
    }

    // 根据当前视图返回数据
    switch (this.currentView) {
      case 'today':
        return this.getTodayChildren();
      case 'week':
        return this.getWeekChildren();
      case 'year':
        return this.getYearChildren();
      case 'total':
        return this.getTotalChildren();
    }
  }

  /** 今日数据 */
  private async getTodayChildren(): Promise<ViewItem[]> {
    const stats = await tokenUsageService.getTodayUsage();
    return [
      new UsageItem('📊 今日统计', ''),
      new UsageItem('Input', formatNumber(stats.inputTokens)),
      new UsageItem('Output', formatNumber(stats.outputTokens)),
      new UsageItem('Cache Read', formatNumber(stats.cacheReadTokens)),
      new UsageItem('─', ''),
      new UsageItem('总计', formatNumber(stats.totalTokens))
    ];
  }

  /** 本周数据 + 柱状图 */
  private async getWeekChildren(): Promise<ViewItem[]> {
    const stats = await tokenUsageService.getWeekUsage();
    const dailyData = await tokenUsageService.getWeekDailyUsage();

    // 计算最大值用于柱状图缩放
    const maxValue = Math.max(...dailyData.map(d => d.totalTokens), 1);

    const items: ViewItem[] = [
      new UsageItem('📊 本周统计', ''),
      new UsageItem('总计', formatNumber(stats.totalTokens))
    ];

    // 添加柱状图标题
    items.push(new UsageItem('', ''));
    items.push(new UsageItem('每日用量分布', ''));

    // 添加每日柱状图
    for (const daily of dailyData) {
      const bar = createBarChart(daily.totalTokens, maxValue, 12);
      items.push(new ChartItem(
        daily.date,
        bar,
        formatNumber(daily.totalTokens)
      ));
    }

    return items;
  }

  /** 本年数据 + 柱状图 */
  private async getYearChildren(): Promise<ViewItem[]> {
    const stats = await tokenUsageService.getYearUsage();
    const monthlyData = await tokenUsageService.getYearMonthlyUsage();

    // 计算最大值用于柱状图缩放
    const maxValue = Math.max(...monthlyData.map(m => m.totalTokens), 1);

    const items: ViewItem[] = [
      new UsageItem('📊 本年统计', ''),
      new UsageItem('总计', formatNumber(stats.totalTokens))
    ];

    // 添加柱状图标题
    items.push(new UsageItem('', ''));
    items.push(new UsageItem('每月用量分布', ''));

    // 添加每月柱状图
    for (const monthly of monthlyData) {
      const bar = createBarChart(monthly.totalTokens, maxValue, 8);
      items.push(new ChartItem(
        `${monthly.month}月`,
        bar,
        formatNumber(monthly.totalTokens)
      ));
    }

    return items;
  }

  /** 总用量数据 */
  private async getTotalChildren(): Promise<ViewItem[]> {
    const yearlyData = await tokenUsageService.getTotalUsage();
    return yearlyData.map(data =>
      new YearItem(data.year, data)
    );
  }

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }
}
