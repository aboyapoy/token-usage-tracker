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
exports.StatusBarController = void 0;
const vscode = __importStar(require("vscode"));
const tokenUsageService_js_1 = require("../service/tokenUsageService.js");
class StatusBarController {
    constructor() {
        this.statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
        this.statusBarItem.command = 'tokenUsage.showToday';
    }
    /** 更新状态栏显示 */
    async update() {
        const stats = await tokenUsageService_js_1.tokenUsageService.getTodayUsage();
        const formatted = this.formatNumber(stats.totalTokens);
        this.statusBarItem.text = `$(database) 今日: ${formatted} tokens`;
        this.statusBarItem.tooltip = `Input: ${this.formatNumber(stats.inputTokens)}\nOutput: ${this.formatNumber(stats.outputTokens)}\nCache: ${this.formatNumber(stats.cacheReadTokens)}`;
        this.statusBarItem.show();
    }
    /** 格式化数字 (添加千分位) */
    formatNumber(num) {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
    /** 显示状态栏 */
    show() {
        this.statusBarItem.show();
    }
    /** 隐藏状态栏 */
    hide() {
        this.statusBarItem.hide();
    }
    /** 释放资源 */
    dispose() {
        this.statusBarItem.dispose();
    }
}
exports.StatusBarController = StatusBarController;
//# sourceMappingURL=statusBarController.js.map