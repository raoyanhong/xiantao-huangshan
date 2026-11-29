import featuredPhoto from '@/assets/image/topic/safety/completed/photo-06.png?url'

const photos = Object.values(import.meta.glob<string>(
  '@/assets/image/topic/safety/completed/*.{png,jpg,jpeg,webp,avif}',
  { eager: true, import: 'default', query: '?url' },
))
const otherPhotos = photos.filter(photo => photo !== featuredPhoto)

/** 列表首条固定展示图一，再随机补一张不同的照片。 */
export function pickCompletedPhotos(showFeaturedPhoto = false) {
  if (photos.length < 2) return [...photos]

  if (showFeaturedPhoto) {
    return [featuredPhoto, otherPhotos[Math.floor(Math.random() * otherPhotos.length)]]
  }

  const first = Math.floor(Math.random() * photos.length)
  const second = Math.floor(Math.random() * (photos.length - 1))
  return [photos[first], photos[second < first ? second : second + 1]]
}
