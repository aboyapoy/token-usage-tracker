import * as fs from 'fs';
import { SessionLine, MessageUsage, UsageStats } from '../types.js';

/** 解析单行 JSONL */
function parseLine(line: string): SessionLine | null {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

/** 判断是否为有效的 assistant 消息 */
function isValidAssistantMessage(data: SessionLine): boolean {
  return data.type === 'assistant' &&
    data.message?.usage !== undefined;
}

/** 从 SessionLine 提取 Usage */
function extractUsage(data: SessionLine): MessageUsage | null {
  if (!isValidAssistantMessage(data)) {
    return null;
  }
  return data.message!.usage!;
}

/** 累加 usage 到 stats */
export function accumulateUsage(stats: UsageStats, usage: MessageUsage): void {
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
export function mergeStats(target: UsageStats, source: UsageStats): void {
  target.inputTokens += source.inputTokens;
  target.outputTokens += source.outputTokens;
  target.cacheReadTokens += source.cacheReadTokens;
  target.totalTokens += source.totalTokens;
}

/** 创建空的 UsageStats */
export function createEmptyStats(): UsageStats {
  return {
    inputTokens: 0,
    outputTokens: 0,
    cacheReadTokens: 0,
    totalTokens: 0
  };
}

/** 解析单个 JSONL 文件，返回符合条件的 UsageStats */
export async function parseJSONLFile(filePath: string, startTime?: number): Promise<UsageStats> {
  return new Promise((resolve) => {
    const stats = createEmptyStats();
    const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
    let buffer = '';

    stream.on('data', (chunk: string | Buffer) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.trim()) continue;

        const data = parseLine(line);
        if (!data) continue;

        // 如果指定了开始时间，检查时间戳
        if (startTime !== undefined && data.timestamp) {
          if (data.timestamp < startTime) continue;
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
export async function parseMultipleFiles(filePaths: string[], startTime?: number): Promise<UsageStats> {
  const totalStats = createEmptyStats();

  for (const file of filePaths) {
    const stats = await parseJSONLFile(file, startTime);
    mergeStats(totalStats, stats);
  }

  return totalStats;
}
