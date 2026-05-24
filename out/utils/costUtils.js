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
exports.calculateCost = calculateCost;
exports.formatCost = formatCost;
exports.getCurrentPrice = getCurrentPrice;
const vscode = __importStar(require("vscode"));
/** 获取配置的每百万 token 价格 */
function getPricePerMillion() {
    const config = vscode.workspace.getConfiguration('tokenUsage');
    return config.get('pricePerMillion', 2);
}
/** 计算 token 使用的费用 */
function calculateCost(tokens) {
    const pricePerMillion = getPricePerMillion();
    return (tokens / 1000000) * pricePerMillion;
}
/** 格式化费用显示 */
function formatCost(cost) {
    if (cost < 0.01) {
        return `¥${(cost * 100).toFixed(2)} 分`;
    }
    return `¥${cost.toFixed(2)}`;
}
/** 获取当前价格配置（用于显示） */
function getCurrentPrice() {
    return getPricePerMillion();
}
//# sourceMappingURL=costUtils.js.map