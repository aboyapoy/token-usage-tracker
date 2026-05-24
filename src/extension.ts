import * as vscode from 'vscode';
import { StatusBarController } from './controller/statusBarController.js';
import { UsageViewProvider } from './controller/usageViewProvider.js';
import { SessionWatcher } from './watcher/sessionWatcher.js';

let statusBarController: StatusBarController;
let usageViewProvider: UsageViewProvider;
let sessionWatcher: SessionWatcher;

export function activate(context: vscode.ExtensionContext) {
  console.log('Token Usage Tracker is now active!');

  // 初始化服务
  statusBarController = new StatusBarController();
  usageViewProvider = new UsageViewProvider();
  sessionWatcher = new SessionWatcher(async () => {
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
  context.subscriptions.push(
    ...commands,
    statusBarController,
    sessionWatcher
  );
}

export function deactivate() {
  statusBarController?.dispose();
  sessionWatcher?.dispose();
}
