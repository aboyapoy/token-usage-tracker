import { UsageStats, YearlyUsage, DailyUsage, MonthlyUsage } from '../types.js';
import { getTodayStart, getWeekStart, getYearStart, getYearFromTimestamp } from '../utils/dateUtils.js';
import { getAllJSONLFiles } from '../utils/pathUtils.js';
import { parseMultipleFiles, createEmptyStats } from '../parser/jsonlParser.js';
import { singleCache, readCache, writeCache, isCacheValid } from './cacheService.js';
import * as fs from 'fs';

export class TokenUsageService {
  /** 获取今日用量 (实时计算) */
  async getTodayUsage(): Promise<UsageStats> {
    const cached = singleCache.get('today');
    if (cached) return cached;

    const startTime = getTodayStart();
    const files = await getAllJSONLFiles();
    const stats = await parseMultipleFiles(files, startTime);

    singleCache.set('today', stats);
    return stats;
  }

  /** 获取本周用量 */
  async getWeekUsage(): Promise<UsageStats> {
    const cached = singleCache.get('week');
    if (cached) return cached;

    // 清除旧缓存
    singleCache.clear();

    const startTime = getWeekStart();
    const files = await getAllJSONLFiles();
    const stats = await parseMultipleFiles(files, startTime);

    singleCache.set('week', stats);
    return stats;
  }

  /** 获取本周每日数据 (周一到周日) */
  async getWeekDailyUsage(): Promise<DailyUsage[]> {
    const startTime = getWeekStart();
    const files = await getAllJSONLFiles();

    // 初始化周一到周日的数据
    const dailyMap = new Map<number, UsageStats>();

    // 解析文件，按天聚合
    for (const file of files) {
      await this.parseFileForDaily(file, startTime, dailyMap);
    }

    // 转换为数组 (0=周一, 6=周日)
    const result: DailyUsage[] = [];
    for (let i = 0; i < 7; i++) {
      const stats = dailyMap.get(i) || createEmptyStats();
      const date = this.getWeekDateString(i);
      result.push({ date, ...stats });
    }

    return result;
  }

  /** 获取本周的日期字符串 */
  private getWeekDateString(dayOffset: number): string {
    const weekStart = new Date(getWeekStart());
    const date = new Date(weekStart.getTime() + dayOffset * 24 * 60 * 60 * 1000);
    const weekDays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    return weekDays[dayOffset];
  }

  /** 获取本年用量 */
  async getYearUsage(): Promise<UsageStats> {
    const cached = singleCache.get('year');
    if (cached) return cached;

    singleCache.clear();

    const startTime = getYearStart();
    const files = await getAllJSONLFiles();
    const stats = await parseMultipleFiles(files, startTime);

    singleCache.set('year', stats);
    return stats;
  }

  /** 获取本年每月数据 (1月到12月) */
  async getYearMonthlyUsage(): Promise<MonthlyUsage[]> {
    const startTime = getYearStart();
    const files = await getAllJSONLFiles();

    // 初始化1-12月的数据
    const monthlyMap = new Map<number, UsageStats>();

    // 解析文件，按月聚合
    for (const file of files) {
      await this.parseFileForMonthly(file, startTime, monthlyMap);
    }

    // 转换为数组
    const result: MonthlyUsage[] = [];
    for (let month = 1; month <= 12; month++) {
      const stats = monthlyMap.get(month) || createEmptyStats();
      result.push({ month, ...stats });
    }

    return result;
  }

  /** 增量更新今日用量 (用于实时更新) */
  async updateTodayUsage(): Promise<UsageStats> {
    singleCache.clear();
    return this.getTodayUsage();
  }

  /** 解析单个文件，按天聚合 */
  private async parseFileForDaily(
    filePath: string,
    startTime: number,
    dailyMap: Map<number, UsageStats>
  ): Promise<void> {
    const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
    let buffer = '';

    return new Promise((resolve) => {
      stream.on('data', (chunk: string | Buffer) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;

          try {
            const data = JSON.parse(line);
            if (data.type === 'assistant' && data.message?.usage && data.timestamp) {
              // 只处理本周的数据
              if (data.timestamp < startTime) continue;

              const date = new Date(data.timestamp);
              const dayOfWeek = (date.getDay() + 6) % 7; // 转换为0=周一,6=周日

              if (!dailyMap.has(dayOfWeek)) {
                dailyMap.set(dayOfWeek, createEmptyStats());
              }

              const stats = dailyMap.get(dayOfWeek)!;
              const usage = data.message.usage;

              stats.inputTokens += usage.input_tokens;
              stats.outputTokens += usage.output_tokens;
              stats.cacheReadTokens += usage.cache_read_input_tokens;
              stats.totalTokens += usage.input_tokens + usage.output_tokens + usage.cache_read_input_tokens;
            }
          } catch {
            // 忽略解析错误
          }
        }
      });

      stream.on('end', () => resolve());
      stream.on('error', () => resolve());
    });
  }

  /** 解析单个文件，按月聚合 */
  private async parseFileForMonthly(
    filePath: string,
    startTime: number,
    monthlyMap: Map<number, UsageStats>
  ): Promise<void> {
    const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
    let buffer = '';

    return new Promise((resolve) => {
      stream.on('data', (chunk: string | Buffer) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;

          try {
            const data = JSON.parse(line);
            if (data.type === 'assistant' && data.message?.usage && data.timestamp) {
              // 只处理本年的数据
              if (data.timestamp < startTime) continue;

              const date = new Date(data.timestamp);
              const month = date.getMonth() + 1; // 1-12

              if (!monthlyMap.has(month)) {
                monthlyMap.set(month, createEmptyStats());
              }

              const stats = monthlyMap.get(month)!;
              const usage = data.message.usage;

              stats.inputTokens += usage.input_tokens;
              stats.outputTokens += usage.output_tokens;
              stats.cacheReadTokens += usage.cache_read_input_tokens;
              stats.totalTokens += usage.input_tokens + usage.output_tokens + usage.cache_read_input_tokens;
            }
          } catch {
            // 忽略解析错误
          }
        }
      });

      stream.on('end', () => resolve());
      stream.on('error', () => resolve());
    });
  }

  /** 获取总用量 (按年份分组) */
  async getTotalUsage(): Promise<YearlyUsage[]> {
    // 检查缓存
    if (await isCacheValid()) {
      const cache = await readCache();
      return cache?.yearlyUsage || [];
    }

    // 全量计算
    const yearlyMap = new Map<number, UsageStats>();
    const files = await getAllJSONLFiles();

    for (const file of files) {
      await this.parseFileForTotal(file, yearlyMap);
    }

    // 转换为数组并排序
    const result: YearlyUsage[] = Array.from(yearlyMap.entries())
      .map(([year, stats]) => ({ year, ...stats }))
      .sort((a, b) => a.year - b.year);

    // 写入缓存
    await writeCache(result);

    return result;
  }

  /** 解析单个文件用于总用量统计 */
  private async parseFileForTotal(
    filePath: string,
    yearlyMap: Map<number, UsageStats>
  ): Promise<void> {
    const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
    let buffer = '';

    return new Promise((resolve) => {
      stream.on('data', (chunk: string | Buffer) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;

          try {
            const data = JSON.parse(line);
            if (data.type === 'assistant' && data.message?.usage && data.timestamp) {
              const year = getYearFromTimestamp(data.timestamp);

              if (!yearlyMap.has(year)) {
                yearlyMap.set(year, createEmptyStats());
              }

              const stats = yearlyMap.get(year)!;
              const usage = data.message.usage;

              stats.inputTokens += usage.input_tokens;
              stats.outputTokens += usage.output_tokens;
              stats.cacheReadTokens += usage.cache_read_input_tokens;
              stats.totalTokens += usage.input_tokens + usage.output_tokens + usage.cache_read_input_tokens;
            }
          } catch {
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

export const tokenUsageService = new TokenUsageService();
