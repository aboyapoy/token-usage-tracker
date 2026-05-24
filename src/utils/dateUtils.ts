/** 获取今天开始时间戳 (00:00:00) */
export function getTodayStart(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

/** 获取本周开始时间戳 (周一 00:00:00) */
export function getWeekStart(): number {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday.getTime();
}

/** 获取本年开始时间戳 (1月1日 00:00:00) */
export function getYearStart(): number {
  const now = new Date();
  return new Date(now.getFullYear(), 0, 1).getTime();
}

/** 从时间戳获取年份 */
export function getYearFromTimestamp(timestamp: number): number {
  return new Date(timestamp).getFullYear();
}

/** 判断时间戳是否在指定时间范围内 */
export function isTimestampInRange(timestamp: number, rangeStart: number): boolean {
  return timestamp >= rangeStart;
}
