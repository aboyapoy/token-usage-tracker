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
exports.getClaudeProjectsPath = getClaudeProjectsPath;
exports.isJSONLFile = isJSONLFile;
exports.getAllJSONLFiles = getAllJSONLFiles;
exports.getCacheFilePath = getCacheFilePath;
const path = __importStar(require("path"));
const os = __importStar(require("os"));
/** 获取 Claude projects 目录路径 */
function getClaudeProjectsPath() {
    // 硬编码路径：C:\Users\dell\.claude\projects
    return 'C:\\Users\\dell\\.claude\\projects';
}
/** 检查路径是否为 JSONL 文件 */
function isJSONLFile(filePath) {
    return filePath.endsWith('.jsonl');
}
/** 获取所有项目目录下的 JSONL 文件 */
async function getAllJSONLFiles() {
    const fs = require('fs').promises;
    const projectsPath = getClaudeProjectsPath();
    const jsonlFiles = [];
    try {
        const projectDirs = await fs.readdir(projectsPath, { withFileTypes: true });
        for (const dir of projectDirs) {
            if (dir.isDirectory()) {
                const dirPath = path.join(projectsPath, dir.name);
                const files = await fs.readdir(dirPath);
                for (const file of files) {
                    if (isJSONLFile(file)) {
                        jsonlFiles.push(path.join(dirPath, file));
                    }
                }
            }
        }
    }
    catch (error) {
        console.error('Error reading projects directory:', error);
    }
    return jsonlFiles;
}
/** 获取缓存文件路径 */
function getCacheFilePath() {
    const homeDir = os.homedir();
    return path.join(homeDir, '.claude', 'token-usage-cache.json');
}
//# sourceMappingURL=pathUtils.js.map