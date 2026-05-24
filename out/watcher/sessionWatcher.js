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
exports.SessionWatcher = void 0;
const vscode = __importStar(require("vscode"));
const pathUtils_js_1 = require("../utils/pathUtils.js");
const cacheService_js_1 = require("../service/cacheService.js");
class SessionWatcher {
    constructor(onDidChange) {
        this.onDidChange = onDidChange;
        this.disposables = [];
    }
    /** 启动监听所有项目的会话文件 */
    async startWatching() {
        // 监听所有项目的 JSONL 文件 (使用绝对路径 glob)
        const projectsPath = (0, pathUtils_js_1.getClaudeProjectsPath)();
        // 使用字符串路径支持工作区外文件监听
        const globPattern = new vscode.RelativePattern(projectsPath, '**/*.jsonl');
        const watcher = vscode.workspace.createFileSystemWatcher(globPattern);
        this.disposables.push(watcher.onDidChange(() => this.onFileChanged()), watcher.onDidCreate(() => this.onFileChanged()), watcher.onDidDelete(() => this.onFileChanged()));
        this.disposables.push(watcher);
    }
    /** 文件变化处理 (带防抖) */
    onFileChanged() {
        // 立即清除缓存，确保下次获取最新数据
        cacheService_js_1.singleCache.clear();
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
            this.onDidChange();
        }, 100); // 减少防抖时间到 100ms
    }
    /** 停止监听 */
    dispose() {
        this.disposables.forEach(d => d.dispose());
        this.disposables = [];
        clearTimeout(this.debounceTimer);
    }
}
exports.SessionWatcher = SessionWatcher;
//# sourceMappingURL=sessionWatcher.js.map