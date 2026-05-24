"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTodayStart = getTodayStart;
exports.getWeekStart = getWeekStart;
exports.getYearStart = getYearStart;
exports.getYearFromTimestamp = getYearFromTimestamp;
exports.isTimestampInRange = isTimestampInRange;
/** 获取今天开始时间戳 (00:00:00) */
function getTodayStart() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}
/** 获取本周开始时间戳 (周一 00:00:00) */
function getWeekStart() {
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(now.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    return monday.getTime();
}
/** 获取本年开始时间戳 (1月1日 00:00:00) */
function getYearStart() {
    const now = new Date();
    return new Date(now.getFullYear(), 0, 1).getTime();
}
/** 从时间戳获取年份 */
function getYearFromTimestamp(timestamp) {
    return new Date(timestamp).getFullYear();
}
/** 判断时间戳是否在指定时间范围内 */
function isTimestampInRange(timestamp, rangeStart) {
    return timestamp >= rangeStart;
}
//# sourceMappingURL=dateUtils.js.map