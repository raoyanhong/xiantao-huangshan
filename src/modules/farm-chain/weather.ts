/** 气象展示口径：WMO 天气代码 → 中文描述 / 图标类型 / 风向名称。 */

export type WeatherIconKind = 'sun' | 'suncloud' | 'cloud' | 'fog' | 'rain' | 'storm'

export function weatherInfo(code: number): [string, WeatherIconKind] {
  if (code === 0) return ['晴', 'sun']
  if (code === 1) return ['晴间多云', 'suncloud']
  if (code === 2) return ['多云', 'suncloud']
  if (code === 3) return ['阴', 'cloud']
  if (code === 45 || code === 48) return ['雾', 'fog']
  if ((code >= 51 && code <= 57) || (code >= 61 && code <= 67)) return ['毛毛雨 / 小雨', 'rain']
  if (code >= 71 && code <= 77) return ['雨夹雪', 'rain']
  if (code >= 80 && code <= 82) return ['阵雨', 'rain']
  if (code >= 85 && code <= 86) return ['阵雪', 'rain']
  if (code >= 95) return ['雷雨', 'storm']
  return ['多云', 'cloud']
}

export function windDirectionName(degree: number): string {
  const names = ['北', '东北', '东', '东南', '南', '西南', '西', '西北']
  return `${names[Math.round((((degree % 360) + 360) % 360) / 45) % 8]}风`
}
