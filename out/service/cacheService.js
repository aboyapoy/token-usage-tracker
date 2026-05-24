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
exports.singleCache = void 0;
exports.readCache = readCache;
exports.writeCache = writeCache;
exports.isCacheValid = isCacheValid;
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const pathUtils_js_1 = require("../utils/pathUtils.js");
const CACHE_VERSION = '1.0.0';
/** 读取缓存文件 */
async function readCache() {
    try {
        const cachePath = (0, pathUtils_js_1.getCacheFilePath)();
        const content = await fs.readFile(cachePath, 'utf8');
        return JSON.parse(content);
    }
    catch {
        return null;
    }
}
/** 写入缓存文件 */
async function writeCache(data) {
    const cacheData = {
        version: CACHE_VERSION,
        lastUpdated: Date.now(),
        processedFiles: await getAllProcessedFiles(),
        yearlyUsage: data
    };
    try {
        const cachePath = (0, pathUtils_js_1.getCacheFilePath)();
        await fs.mkdir(path.dirname(cachePath), { recursive: true });
        await fs.writeFile(cachePath, JSON.stringify(cacheData, null, 2));
    }
    catch (error) {
        console.error('Failed to write cache:', error);
    }
}
/** 获取所有已处理的文件列表 */
async function getAllProcessedFiles() {
    const cache = await readCache();
    return cache?.processedFiles || [];
}
/** 检查缓存是否有效 (无新文件) */
async function isCacheValid() {
    const cache = await readCache();
    if (!cache)
        return false;
    // 检查版本
    if (cache.version !== CACHE_VERSION)
        return false;
    // 获取当前所有文件
    const currentFiles = await (0, pathUtils_js_1.getAllJSONLFiles)();
    // 检查是否有新文件
    const cachedFileSet = new Set(cache.processedFiles);
    const newFiles = currentFiles.filter(f => !cachedFileSet.has(f));
    return newFiles.length === 0;
}
/** 单条缓存 (用于今日/本周/本年) */
class SingleCache {
    constructor() {
        this.currentRange = '';
        this.data = null;
    }
    set(range, stats) {
        this.currentRange = range;
        this.data = stats;
    }
    get(range) {
        if (this.currentRange !== range) {
            return null;
        }
        return this.data;
    }
    clear() {
        this.currentRange = '';
        this.data = null;
    }
    /** 清除特定范围的缓存 */
    invalidate(range) {
        if (this.currentRange === range) {
            this.currentRange = '';
            this.data = null;
        }
    }
}
exports.singleCache = new SingleCache();
//# sourceMappingURL=cacheService.js.map