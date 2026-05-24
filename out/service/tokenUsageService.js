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
exports.tokenUsageService = exports.TokenUsageService = void 0;
const dateUtils_js_1 = require("../utils/dateUtils.js");
const pathUtils_js_1 = require("../utils/pathUtils.js");
const jsonlParser_js_1 = require("../parser/jsonlParser.js");
const cacheService_js_1 = require("./cacheService.js");
const fs = __importStar(require("fs"));
class TokenUsageService {
    /** 获取今日用量 (实时计算) */
    async getTodayUsage() {
        const cached = cacheService_js_1.singleCache.get('today');
        if (cached)
            return cached;
        const startTime = (0, dateUtils_js_1.getTodayStart)();
        const files = await (0, pathUtils_js_1.getAllJSONLFiles)();
        const stats = await (0, jsonlParser_js_1.parseMultipleFiles)(files, startTime);
        cacheService_js_1.singleCache.set('today', stats);
        return stats;
    }
    /** 获取本周用量 */
    async getWeekUsage() {
        const cached = cacheService_js_1.singleCache.get('week');
        if (cached)
            return cached;
        // 清除旧缓存
        cacheService_js_1.singleCache.clear();
        const startTime = (0, dateUtils_js_1.getWeekStart)();
        const files = await (0, pathUtils_js_1.getAllJSONLFiles)();
        const stats = await (0, jsonlParser_js_1.parseMultipleFiles)(files, startTime);
        cacheService_js_1.singleCache.set('week', stats);
        return stats;
    }
    /** 获取本周每日数据 (周一到周日) */
    async getWeekDailyUsage() {
        const startTime = (0, dateUtils_js_1.getWeekStart)();
        const files = await (0, pathUtils_js_1.getAllJSONLFiles)();
        // 初始化周一到周日的数据
        const dailyMap = new Map();
        // 解析文件，按天聚合
        for (const file of files) {
            await this.parseFileForDaily(file, startTime, dailyMap);
        }
        // 转换为数组 (0=周一, 6=周日)
        const result = [];
        for (let i = 0; i < 7; i++) {
            const stats = dailyMap.get(i) || (0, jsonlParser_js_1.createEmptyStats)();
            const date = this.getWeekDateString(i);
            result.push({ date, ...stats });
        }
        return result;
    }
    /** 获取本周的日期字符串 */
    getWeekDateString(dayOffset) {
        const weekStart = new Date((0, dateUtils_js_1.getWeekStart)());
        const date = new Date(weekStart.getTime() + dayOffset * 24 * 60 * 60 * 1000);
        const weekDays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
        return weekDays[dayOffset];
    }
    /** 获取本年用量 */
    async getYearUsage() {
        const cached = cacheService_js_1.singleCache.get('year');
        if (cached)
            return cached;
        cacheService_js_1.singleCache.clear();
        const startTime = (0, dateUtils_js_1.getYearStart)();
        const files = await (0, pathUtils_js_1.getAllJSONLFiles)();
        const stats = await (0, jsonlParser_js_1.parseMultipleFiles)(files, startTime);
        cacheService_js_1.singleCache.set('year', stats);
        return stats;
    }
    /** 获取本年每月数据 (1月到12月) */
    async getYearMonthlyUsage() {
        const startTime = (0, dateUtils_js_1.getYearStart)();
        const files = await (0, pathUtils_js_1.getAllJSONLFiles)();
        // 初始化1-12月的数据
        const monthlyMap = new Map();
        // 解析文件，按月聚合
        for (const file of files) {
            await this.parseFileForMonthly(file, startTime, monthlyMap);
        }
        // 转换为数组
        const result = [];
        for (let month = 1; month <= 12; month++) {
            const stats = monthlyMap.get(month) || (0, jsonlParser_js_1.createEmptyStats)();
            result.push({ month, ...stats });
        }
        return result;
    }
    /** 增量更新今日用量 (用于实时更新) */
    async updateTodayUsage() {
        cacheService_js_1.singleCache.clear();
        return this.getTodayUsage();
    }
    /** 解析单个文件，按天聚合 */
    async parseFileForDaily(filePath, startTime, dailyMap) {
        const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
        let buffer = '';
        return new Promise((resolve) => {
            stream.on('data', (chunk) => {
                buffer += chunk.toString();
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';
                for (const line of lines) {
                    if (!line.trim())
                        continue;
                    try {
                        const data = JSON.parse(line);
                        if (data.type === 'assistant' && data.message?.usage && data.timestamp) {
                            // 只处理本周的数据
                            if (data.timestamp < startTime)
                                continue;
                            const date = new Date(data.timestamp);
                            const dayOfWeek = (date.getDay() + 6) % 7; // 转换为0=周一,6=周日
                            if (!dailyMap.has(dayOfWeek)) {
                                dailyMap.set(dayOfWeek, (0, jsonlParser_js_1.createEmptyStats)());
                            }
                            const stats = dailyMap.get(dayOfWeek);
                            const usage = data.message.usage;
                            stats.inputTokens += usage.input_tokens;
                            stats.outputTokens += usage.output_tokens;
                            stats.cacheReadTokens += usage.cache_read_input_tokens;
                            stats.totalTokens += usage.input_tokens + usage.output_tokens + usage.cache_read_input_tokens;
                        }
                    }
                    catch {
                        // 忽略解析错误
                    }
                }
            });
            stream.on('end', () => resolve());
            stream.on('error', () => resolve());
        });
    }
    /** 解析单个文件，按月聚合 */
    async parseFileForMonthly(filePath, startTime, monthlyMap) {
        const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
        let buffer = '';
        return new Promise((resolve) => {
            stream.on('data', (chunk) => {
                buffer += chunk.toString();
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';
                for (const line of lines) {
                    if (!line.trim())
                        continue;
                    try {
                        const data = JSON.parse(line);
                        if (data.type === 'assistant' && data.message?.usage && data.timestamp) {
                            // 只处理本年的数据
                            if (data.timestamp < startTime)
                                continue;
                            const date = new Date(data.timestamp);
                            const month = date.getMonth() + 1; // 1-12
                            if (!monthlyMap.has(month)) {
                                monthlyMap.set(month, (0, jsonlParser_js_1.createEmptyStats)());
                            }
                            const stats = monthlyMap.get(month);
                            const usage = data.message.usage;
                            stats.inputTokens += usage.input_tokens;
                            stats.outputTokens += usage.output_tokens;
                            stats.cacheReadTokens += usage.cache_read_input_tokens;
                            stats.totalTokens += usage.input_tokens + usage.output_tokens + usage.cache_read_input_tokens;
                        }
                    }
                    catch {
                        // 忽略解析错误
                    }
                }
            });
            stream.on('end', () => resolve());
            stream.on('error', () => resolve());
        });
    }
    /** 获取总用量 (按年份分组) */
    async getTotalUsage() {
        // 检查缓存
        if (await (0, cacheService_js_1.isCacheValid)()) {
            const cache = await (0, cacheService_js_1.readCache)();
            return cache?.yearlyUsage || [];
        }
        // 全量计算
        const yearlyMap = new Map();
        const files = await (0, pathUtils_js_1.getAllJSONLFiles)();
        for (const file of files) {
            await this.parseFileForTotal(file, yearlyMap);
        }
        // 转换为数组并排序
        const result = Array.from(yearlyMap.entries())
            .map(([year, stats]) => ({ year, ...stats }))
            .sort((a, b) => a.year - b.year);
        // 写入缓存
        await (0, cacheService_js_1.writeCache)(result);
        return result;
    }
    /** 解析单个文件用于总用量统计 */
    async parseFileForTotal(filePath, yearlyMap) {
        const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
        let buffer = '';
        return new Promise((resolve) => {
            stream.on('data', (chunk) => {
                buffer += chunk.toString();
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';
                for (const line of lines) {
                    if (!line.trim())
                        continue;
                    try {
                        const data = JSON.parse(line);
                        if (data.type === 'assistant' && data.message?.usage && data.timestamp) {
                            const year = (0, dateUtils_js_1.getYearFromTimestamp)(data.timestamp);
                            if (!yearlyMap.has(year)) {
                                yearlyMap.set(year, (0, jsonlParser_js_1.createEmptyStats)());
                            }
                            const stats = yearlyMap.get(year);
                            const usage = data.message.usage;
                            stats.inputTokens += usage.input_tokens;
                            stats.outputTokens += usage.output_tokens;
                            stats.cacheReadTokens += usage.cache_read_input_tokens;
                            stats.totalTokens += usage.input_tokens + usage.output_tokens + usage.cache_read_input_tokens;
                        }
                    }
                    catch {
                        // 忽略解析错误
                    }
                }
            });
            stream.on('end', () => {
                resolve();
            });
            stream.on('error', () => {
                resolve();
            });
        });
    }
}
exports.TokenUsageService = TokenUsageService;
exports.tokenUsageService = new TokenUsageService();
//# sourceMappingURL=tokenUsageService.js.map