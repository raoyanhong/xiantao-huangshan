<template>
  <div v-if="slides.length" class="product-gallery" role="group" aria-label="企业产品图片">
    <el-carousel
      height="128px"
      :type="slides.length > 1 ? 'card' : undefined"
      :card-scale="0.81"
      :autoplay="slides.length > 1 && !paused"
      :interval="4500"
      :indicator-position="slides.length > 1 ? 'outside' : 'none'"
      trigger="click"
      arrow="never"
    >
      <el-carousel-item v-for="slide in slides" :key="slide.name">
        <figure class="product-gallery__card">
          <img
            :src="slide.image"
            alt=""
            :class="{ 'is-contained': slide.fit === 'contain' }"
          />
          <figcaption>{{ slide.name }}</figcaption>
        </figure>
      </el-carousel-item>
    </el-carousel>
    <button
      v-if="slides.length > 1"
      type="button"
      class="product-gallery__play"
      :aria-label="paused ? '播放产品轮播' : '暂停产品轮播'"
      @click="paused = !paused"
    >
      <component :is="paused ? VideoPlay : VideoPause" aria-hidden="true" />
    </button>
  </div>
  <p v-else class="product-gallery__empty">暂无产品图片</p>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { VideoPause, VideoPlay } from '@element-plus/icons-vue'
import type { CompanyProductSlide } from '../company-product-slides'

defineProps<{ slides: CompanyProductSlide[] }>()

// 偏好减少动态效果时，默认暂停自动轮播。
const paused = ref(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
</script>

<style scoped>
.product-gallery {
  position: relative;
  flex: none;
  min-width: 0;
}

.product-gallery__card {
  position: relative;
  box-sizing: border-box;
  height: 100%;
  margin: 0;
  overflow: hidden;
  border: 1px solid #a5c8e3;
  border-radius: 10px;
  background: radial-gradient(ellipse at 50% 20%, #d6ecf9, #8babca);
}

.product-gallery :deep(.el-carousel__item) {
  border-radius: 10px;
}

.product-gallery :deep(.el-carousel__item.is-active) {
  box-shadow: 0 4px 12px #15437138;
}

.product-gallery :deep(.el-carousel__mask) {
  opacity: 0.16;
  background: #0a2845;
}

.product-gallery__card img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.product-gallery__card img.is-contained {
  box-sizing: border-box;
  padding: 5px 8px 26px;
  object-fit: contain;
}

.product-gallery__card figcaption {
  position: absolute;
  inset: auto 0 0;
  overflow: hidden;
  padding: 14px 9px 7px;
  background: linear-gradient(transparent, #071d33e8);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  line-height: 20px;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-gallery :deep(.el-carousel__button) {
  width: 16px;
  height: 3px;
  border-radius: 3px;
  background: #547da5;
  opacity: 0.58;
}

.product-gallery :deep(.el-carousel__indicator.is-active .el-carousel__button) {
  background: #2879ee;
  opacity: 1;
}

.product-gallery__play {
  position: absolute;
  right: 8px;
  bottom: 0;
  display: grid;
  width: 24px;
  height: 24px;
  padding: 4px;
  place-items: center;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: #205c9a;
  cursor: pointer;
}

.product-gallery__play:hover {
  background: #2879ee20;
}

.product-gallery__play svg {
  width: 16px;
  height: 16px;
}

.product-gallery__empty {
  flex: none;
  margin: 0;
  padding: 10px;
}

:global(body.dark) .product-gallery__card {
  border-color: #3f759e;
  background: radial-gradient(ellipse at 50% 20%, #305984, #15304b);
}

:global(body.dark) .product-gallery__play {
  color: #c6e2ff;
}

@media (prefers-reduced-motion: reduce) {
  .product-gallery :deep(.el-carousel__item) {
    transition: none;
  }
}
</style>
