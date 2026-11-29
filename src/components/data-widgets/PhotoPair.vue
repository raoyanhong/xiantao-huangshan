<template>
  <div class="cp-photos" :class="{ 'is-fill': fill, 'is-single': wide || photos.length <= 1 }">
    <div v-for="photo in photos" :key="photo.imageKey" class="cp-photo" :class="{ 'cp-photo-wide': wide }">
      <img class="cp-photo-jpg" :src="resolve(photo.imageKey)" alt="" loading="lazy" />
      <span>{{ photo.caption }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
interface PhotoItem {
  imageKey: string
  caption: string
}

withDefaults(defineProps<{
  photos: PhotoItem[]
  resolve: (imageKey: string) => string
  /** 撑满容器高度，用于页签内铺满 */
  fill?: boolean
  /** 单张通栏，对应原来的 cp-photo-wide */
  wide?: boolean
}>(), {
  fill: false,
  wide: false,
})
</script>

<style scoped>
.cp-photos.is-single {
  grid-template-columns: 1fr;
}
.cp-photos.is-fill {
  height: 100%;
  grid-auto-rows: minmax(0, 1fr);
}
.cp-photos.is-fill .cp-photo {
  height: 100%;
  min-height: 64px;
}
.cp-photos.is-fill .cp-photo img.cp-photo-jpg {
  height: 100%;
}
</style>
