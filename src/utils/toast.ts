/**
 * 轻提示已按需求全局关闭（不再在底部显示任何 toast）。
 *
 * 保留空函数是为了不改动各业务模块中的调用点；
 * #toast 节点与样式已从布局和 prototype.css 中移除。
 */
export function toast(_message: string): void {
  // no-op
}
