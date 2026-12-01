import { onMounted, onUnmounted, ref } from 'vue'
import { getSaleDay } from './priceData'

export function useSaleDay() {
  const saleDay = ref(getSaleDay())
  let timer: number | undefined

  onMounted(() => {
    // 页面持续打开时，按北京时间切换当天报价。
    saleDay.value = getSaleDay()
    timer = window.setInterval(() => {
      saleDay.value = getSaleDay()
    }, 1000)
  })

  onUnmounted(() => window.clearInterval(timer))

  return saleDay
}
