"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsageViewProvider = void 0;
const vscode = __importStar(require("vscode"));
const vscode_1 = require("vscode");
const tokenUsageService_js_1 = require("../service/tokenUsageService.js");
/** 格式化数字 */
function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
/** 创建简单的文本柱状图 */
function createBarChart(value, maxValue, maxWidth = 10) {
    if (maxValue === 0)
        return '▫';
    const length = Math.min(maxWidth, Math.round((value / maxValue) * maxWidth));
    return '█'.repeat(length) + '▫'.repeat(maxWidth - length);
}
/** 使用统计项 */
class UsageItem extends vscode.TreeItem {
    constructor(label, value, collapsibleState = vscode_1.TreeItemCollapsibleState.None) {
        super(label, collapsibleState);
        this.label = label;
        this.value = value;
        this.collapsibleState = collapsibleState;
        this.description = value;
    }
}
/** 年份项 */
class YearItem extends vscode.TreeItem {
    constructor(year, stats, collapsibleState = vscode_1.TreeItemCollapsibleState.Collapsed) {
        super(`${year}年`, collapsibleState);
        this.year = year;
        this.stats = stats;
        this.collapsibleState = collapsibleState;
        this.description = `${formatNumber(stats.totalTokens)} tokens`;
    }
}
/** 柱状图项 */
class ChartItem extends vscode.TreeItem {
    constructor(label, chartLine, value, collapsibleState = vscode_1.TreeItemCollapsibleState.None) {
        super(label, collapsibleState);
        this.label = label;
        this.chartLine = chartLine;
        this.value = value;
        this.collapsibleState = collapsibleState;
        this.description = `${chartLine} ${value}`;
    }
}
class UsageViewProvider {
    constructor() {
        this._onDidChangeTreeData = new vscode_1.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
        this.currentView = 'today';
    }
    /** 切换视图 */
    async switchView(view) {
        this.currentView = view;
        this._onDidChangeTreeData.fire();
    }
    getTreeItem(element) {
        return element;
    }
    async getChildren(element) {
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
    async getTodayChildren() {
        const stats = await tokenUsageService_js_1.tokenUsageService.getTodayUsage();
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
    async getWeekChildren() {
        const stats = await tokenUsageService_js_1.tokenUsageService.getWeekUsage();
        const dailyData = await tokenUsageService_js_1.tokenUsageService.getWeekDailyUsage();
        // 计算最大值用于柱状图缩放
        const maxValue = Math.max(...dailyData.map(d => d.totalTokens), 1);
        const items = [
            new UsageItem('📊 本周统计', ''),
            new UsageItem('总计', formatNumber(stats.totalTokens))
        ];
        // 添加柱状图标题
        items.push(new UsageItem('', ''));
        items.push(new UsageItem('每日用量分布', ''));
        // 添加每日柱状图
        for (const daily of dailyData) {
            const bar = createBarChart(daily.totalTokens, maxValue, 12);
            items.push(new ChartItem(daily.date, bar, formatNumber(daily.totalTokens)));
        }
        return items;
    }
    /** 本年数据 + 柱状图 */
    async getYearChildren() {
        const stats = await tokenUsageService_js_1.tokenUsageService.getYearUsage();
        const monthlyData = await tokenUsageService_js_1.tokenUsageService.getYearMonthlyUsage();
        // 计算最大值用于柱状图缩放
        const maxValue = Math.max(...monthlyData.map(m => m.totalTokens), 1);
        const items = [
            new UsageItem('📊 本年统计', ''),
            new UsageItem('总计', formatNumber(stats.totalTokens))
        ];
        // 添加柱状图标题
        items.push(new UsageItem('', ''));
        items.push(new UsageItem('每月用量分布', ''));
        // 添加每月柱状图
        for (const monthly of monthlyData) {
            const bar = createBarChart(monthly.totalTokens, maxValue, 8);
            items.push(new ChartItem(`${monthly.month}月`, bar, formatNumber(monthly.totalTokens)));
        }
        return items;
    }
    /** 总用量数据 */
    async getTotalChildren() {
        const yearlyData = await tokenUsageService_js_1.tokenUsageService.getTotalUsage();
        return yearlyData.map(data => new YearItem(data.year, data));
    }
    refresh() {
        this._onDidChangeTreeData.fire();
    }
}
exports.UsageViewProvider = UsageViewProvider;
//# sourceMappingURL=usageViewProvider.js.map