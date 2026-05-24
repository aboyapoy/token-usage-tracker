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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const statusBarController_js_1 = require("./controller/statusBarController.js");
const usageViewProvider_js_1 = require("./controller/usageViewProvider.js");
const sessionWatcher_js_1 = require("./watcher/sessionWatcher.js");
let statusBarController;
let usageViewProvider;
let sessionWatcher;
function activate(context) {
    console.log('Token Usage Tracker is now active!');
    // 初始化服务
    statusBarController = new statusBarController_js_1.StatusBarController();
    usageViewProvider = new usageViewProvider_js_1.UsageViewProvider();
    sessionWatcher = new sessionWatcher_js_1.SessionWatcher(async () => {
        // 文件变化时更新状态栏
        await statusBarController.update();
        usageViewProvider.refresh();
    });
    // 注册树形视图
    vscode.window.registerTreeDataProvider('tokenUsageView', usageViewProvider);
    // 注册命令
    const commands = [
        vscode.commands.registerCommand('tokenUsage.showToday', async () => {
            await usageViewProvider.switchView('today');
        }),
        vscode.commands.registerCommand('tokenUsage.showWeek', async () => {
            await usageViewProvider.switchView('week');
        }),
        vscode.commands.registerCommand('tokenUsage.showYear', async () => {
            await usageViewProvider.switchView('year');
        }),
        vscode.commands.registerCommand('tokenUsage.showTotal', async () => {
            await usageViewProvider.switchView('total');
        })
    ];
    // 启动文件监听
    sessionWatcher.startWatching();
    // 初始化状态栏
    statusBarController.update();
    // 添加到 disposables
    context.subscriptions.push(...commands, statusBarController, sessionWatcher);
}
function deactivate() {
    statusBarController?.dispose();
    sessionWatcher?.dispose();
}
//# sourceMappingURL=extension.js.map