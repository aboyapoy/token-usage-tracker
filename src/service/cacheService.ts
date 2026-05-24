import * as fs from 'fs/promises';
import * as path from 'path';
import { YearlyUsage, CacheData, UsageStats } from '../types.js';
import { getCacheFilePath, getAllJSONLFiles } from '../utils/pathUtils.js';

const CACHE_VERSION = '1.0.0';

/** 读取缓存文件 */
export async function readCache(): Promise<CacheData | null> {
  try {
    const cachePath = getCacheFilePath();
    const content = await fs.readFile(cachePath, 'utf8');
    return JSON.parse(content) as CacheData;
  } catch {
    return null;
  }
}

/** 写入缓存文件 */
export async function writeCache(data: YearlyUsage[]): Promise<void> {
  const cacheData: CacheData = {
    version: CACHE_VERSION,
    lastUpdated: Date.now(),
    processedFiles: await getAllProcessedFiles(),
    yearlyUsage: data
  };

  try {
    const cachePath = getCacheFilePath();
    await fs.mkdir(path.dirname(cachePath), { recursive: true });
    await fs.writeFile(cachePath, JSON.stringify(cacheData, null, 2));
  } catch (error) {
    console.error('Failed to write cache:', error);
  }
}

/** 获取所有已处理的文件列表 */
async function getAllProcessedFiles(): Promise<string[]> {
  const cache = await readCache();
  return cache?.processedFiles || [];
}

/** 检查缓存是否有效 (无新文件) */
export async function isCacheValid(): Promise<boolean> {
  const cache = await readCache();
  if (!cache) return false;

  // 检查版本
  if (cache.version !== CACHE_VERSION) return false;

  // 获取当前所有文件
  const currentFiles = await getAllJSONLFiles();

  // 检查是否有新文件
  const cachedFileSet = new Set(cache.processedFiles);
  const newFiles = currentFiles.filter(f => !cachedFileSet.has(f));

  return newFiles.length === 0;
}

/** 单条缓存 (用于今日/本周/本年) */
class SingleCache {
  private currentRange: string = '';
  private data: UsageStats | null = null;

  set(range: string, stats: UsageStats): void {
    this.currentRange = range;
    this.data = stats;
  }

  get(range: string): UsageStats | null {
    if (this.currentRange !== range) {
      return null;
    }
    return this.data;
  }

  clear(): void {
    this.currentRange = '';
    this.data = null;
  }

  /** 清除特定范围的缓存 */
  invalidate(range: string): void {
    if (this.currentRange === range) {
      this.currentRange = '';
      this.data = null;
    }
  }
}

export const singleCache = new SingleCache();
