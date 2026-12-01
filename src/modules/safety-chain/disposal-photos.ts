import firstRecordPhoto1 from '@/assets/image/topic/safety/completed-records/record-photo-1.jpg?url'
import firstRecordPhoto2 from '@/assets/image/topic/safety/completed-records/record-photo-2.jpg?url'
import secondRecordPhoto1 from '@/assets/image/topic/safety/completed-records/record-photo-3.jpg?url'
import secondRecordPhoto2 from '@/assets/image/topic/safety/completed-records/record-photo-4.jpg?url'

const photos = Object.values(import.meta.glob<string>(
  '@/assets/image/topic/safety/completed/*.{png,jpg,jpeg,webp,avif}',
  { eager: true, import: 'default', query: '?url' },
))
const recordPhotos = [
  [firstRecordPhoto1, firstRecordPhoto2],
  [secondRecordPhoto1, secondRecordPhoto2],
]

/** 看板前两条记录按文档顺序各展示两张照片，其余记录从原图库随机取图。 */
export function pickCompletedPhotos(boardRowIndex = -1) {
  const fixedPhotos = recordPhotos[boardRowIndex]
  if (fixedPhotos) return fixedPhotos
  if (photos.length < 2) return [...photos]

  const first = Math.floor(Math.random() * photos.length)
  const second = Math.floor(Math.random() * (photos.length - 1))
  return [photos[first], photos[second < first ? second : second + 1]]
}
