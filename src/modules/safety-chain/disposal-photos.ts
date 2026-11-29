const photos = Object.values(import.meta.glob<string>(
  '@/assets/image/topic/safety/completed/*.{png,jpg,jpeg,webp,avif}',
  { eager: true, import: 'default', query: '?url' },
))

/** 打开已办结详情时，从共享素材池随机选两张不同的照片。 */
export function pickCompletedPhotos() {
  if (photos.length < 2) return [...photos]

  const first = Math.floor(Math.random() * photos.length)
  const second = Math.floor(Math.random() * (photos.length - 1))
  return [photos[first], photos[second < first ? second : second + 1]]
}
