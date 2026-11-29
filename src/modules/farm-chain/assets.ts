import uav1 from '@/assets/image/video/uav-1.jpg'
import uav2 from '@/assets/image/video/uav-2.jpg'
import uav3 from '@/assets/image/video/uav-3.jpg'
import uav4 from '@/assets/image/video/uav-4.jpg'
import video1 from '@/assets/image/video/video-1.jpg'
import video2 from '@/assets/image/video/video-2.jpg'
import video3 from '@/assets/image/video/video-3.jpg'
import video4 from '@/assets/image/video/video-4.jpg'

/** 视频画面资源映射：JSON 只存 imageKey */
export const VIDEO_IMAGES: Record<string, string> = {
  'uav-1': uav1,
  'uav-2': uav2,
  'uav-3': uav3,
  'uav-4': uav4,
  'video-1': video1,
  'video-2': video2,
  'video-3': video3,
  'video-4': video4,
}

export function resolveVideoImage(imageKey: string): string {
  return VIDEO_IMAGES[imageKey] ?? ''
}
