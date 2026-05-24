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
exports.accumulateUsage = accumulateUsage;
exports.mergeStats = mergeStats;
exports.createEmptyStats = createEmptyStats;
exports.parseJSONLFile = parseJSONLFile;
exports.parseMultipleFiles = parseMultipleFiles;
const fs = __importStar(require("fs"));
/** 解析单行 JSONL */
function parseLine(line) {
    try {
        return JSON.parse(line);
    }
    catch {
        return null;
    }
}
/** 判断是否为有效的 assistant 消息 */
function isValidAssistantMessage(data) {
    return data.type === 'assistant' &&
        data.message?.usage !== undefined;
}
/** 从 SessionLine 提取 Usage */
function extractUsage(data) {
    if (!isValidAssistantMessage(data)) {
        return null;
    }
    return data.message.usage;
}
/** 累加 usage 到 stats */
function accumulateUsage(stats, usage) {
    // 使用默认值 0 防止 NaN
    const inputTokens = usage.input_tokens ?? 0;
    const outputTokens = usage.output_tokens ?? 0;
    const cacheReadTokens = usage.cache_read_input_tokens ?? 0;

    stats.inputTokens += inputTokens;
    stats.outputTokens += outputTokens;
    stats.cacheReadTokens += cacheReadTokens;
    stats.totalTokens += inputTokens + outputTokens + cacheReadTokens;
}
/** 合并两个 UsageStats */
function mergeStats(target, source) {
    target.inputTokens += source.inputTokens;
    target.outputTokens += source.outputTokens;
    target.cacheReadTokens += source.cacheReadTokens;
    target.totalTokens += source.totalTokens;
}
/** 创建空的 UsageStats */
function createEmptyStats() {
    return {
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
        totalTokens: 0
    };
}
/** 解析单个 JSONL 文件，返回符合条件的 UsageStats */
async function parseJSONLFile(filePath, startTime) {
    return new Promise((resolve) => {
        const stats = createEmptyStats();
        const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
        let buffer = '';
        stream.on('data', (chunk) => {
            buffer += chunk.toString();
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) {
                if (!line.trim())
                    continue;
                const data = parseLine(line);
                if (!data)
                    continue;
                // 如果指定了开始时间，检查时间戳
                if (startTime !== undefined && data.timestamp) {
                    if (data.timestamp < startTime)
                        continue;
                }
                const usage = extractUsage(data);
                if (usage) {
                    accumulateUsage(stats, usage);
                }
            }
        });
        stream.on('end', () => {
            // 处理剩余的 buffer
            if (buffer.trim()) {
                const data = parseLine(buffer);
                if (data) {
                    const usage = extractUsage(data);
                    if (usage) {
                        accumulateUsage(stats, usage);
                    }
                }
            }
            resolve(stats);
        });
        stream.on('error', () => {
            resolve(stats);
        });
    });
}
/** 解析多个文件并聚合 */
async function parseMultipleFiles(filePaths, startTime) {
    const totalStats = createEmptyStats();
    for (const file of filePaths) {
        const stats = await parseJSONLFile(file, startTime);
        mergeStats(totalStats, stats);
    }
    return totalStats;
}
//# sourceMappingURL=jsonlParser.js.map