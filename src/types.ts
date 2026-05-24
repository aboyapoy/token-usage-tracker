/** 单条消息的 token 使用数据 */
export interface MessageUsage {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens: number;
  cache_read_input_tokens: number;
}

/** 聚合后的统计数据 */
export interface UsageStats {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  totalTokens: number;
}

/** 按年份的统计数据 */
export interface YearlyUsage extends UsageStats {
  year: number;
}

/** 按日期的统计数据 */
export interface DailyUsage extends UsageStats {
  date: string;  // YYYY-MM-DD
}

/** 按月的统计数据 */
export interface MonthlyUsage extends UsageStats {
  month: number;  // 1-12
}

/** 时间范围类型 */
export type TimeRange = 'today' | 'week' | 'year' | 'total';

/** JSONL 会话文件的行数据 */
export interface SessionLine {
  type: string;
  timestamp?: number;
  message?: {
    usage?: MessageUsage;
  };
}

/** 缓存数据结构 */
export interface CacheData {
  version: string;
  lastUpdated: number;
  processedFiles: string[];
  yearlyUsage: YearlyUsage[];
}
