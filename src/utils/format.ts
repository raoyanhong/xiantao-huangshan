export function formatUsd(value: number): string {
  return `$${Math.round(value).toLocaleString('en-US')}`
}

/** 金额较大时使用紧凑写法，全链路统一按 USD 展示 */
export function formatUsdCompact(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 1e8) return `$${(value / 1e8).toFixed(2)} 亿`
  if (abs >= 1e4) return `$${(value / 1e4).toFixed(2)} 万`
  return formatUsd(value)
}
