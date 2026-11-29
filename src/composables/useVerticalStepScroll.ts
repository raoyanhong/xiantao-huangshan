/**
 * 纵向逐卡停顿滚动（专家团队 / 水质站点复用）。
 * 基于原生 scrollTop 实现：既支持自动逐卡平滑滚动与无缝循环，又完整保留鼠标滚轮手动上下滚动能力；
 * hover 或手动滚动后自动暂歇，移开后从当前位置顺滑续滚；返回清理函数。
 */
export function startVerticalStepScroll(
  win: HTMLElement,
  every: number,
  first: number,
  options: { repeatedTrack?: boolean; paused?: () => boolean } = {},
): () => void {
  const repeatedTrack = options.repeatedTrack ?? true
  let moveTimer: number | undefined
  let wrapTimer: number | undefined
  let lastManualTime = 0
  let disposed = false

  const track = () => win.firstElementChild as HTMLElement | null

  const initial = track()
  if (!initial) return () => undefined
  initial.style.transition = 'none'
  initial.style.transform = 'none'
  win.style.overflowY = 'auto'

  const getMetrics = () => {
    const el = track()
    if (!el || el.children.length < 2) return null
    const total = Math.floor(el.children.length / 2)
    if (!total) return null
    const firstEl = el.children[0] as HTMLElement
    const secondEl = el.children[1] as HTMLElement
    const stepHeight = Math.max(1, secondEl.offsetTop - firstEl.offsetTop || firstEl.offsetHeight)
    const loopAnchor = el.children[total] as HTMLElement | undefined
    const halfHeight = loopAnchor ? loopAnchor.offsetTop - firstEl.offsetTop : total * stepHeight
    return { stepHeight, halfHeight }
  }

  const onManualInteract = () => {
    lastManualTime = Date.now()
  }

  win.addEventListener('wheel', onManualInteract, { passive: true })
  win.addEventListener('pointerdown', onManualInteract, { passive: true })
  win.addEventListener('touchstart', onManualInteract, { passive: true })

  const tick = () => {
    if (disposed) return
    if (options.paused?.() || win.matches(repeatedTrack ? ':hover' : ':hover, :focus-within') || Date.now() - lastManualTime < 2500) {
      moveTimer = window.setTimeout(tick, 600)
      return
    }
    const metrics = getMetrics()
    if (!metrics || metrics.halfHeight <= 0) {
      moveTimer = window.setTimeout(tick, 600)
      return
    }
    const { stepHeight, halfHeight } = metrics
    if (!repeatedTrack) {
      const end = win.scrollHeight - win.clientHeight
      if (end > 0) {
        const next = (Math.floor(win.scrollTop / stepHeight) + 1) * stepHeight
        win.scrollTo({ top: win.scrollTop >= end - 1 ? 0 : Math.min(next, end), behavior: 'smooth' })
      }
      moveTimer = window.setTimeout(tick, every)
      return
    }
    if (win.scrollTop >= halfHeight - 1) {
      win.scrollTop = win.scrollTop - halfHeight
    }
    const nextTop = (Math.floor(win.scrollTop / stepHeight) + 1) * stepHeight
    win.scrollTo({ top: nextTop, behavior: 'smooth' })

    if (nextTop >= halfHeight - 1) {
      wrapTimer = window.setTimeout(() => {
        if (!disposed && win.scrollTop >= halfHeight - 1) {
          win.scrollTop = win.scrollTop - halfHeight
        }
      }, 700)
    }
    moveTimer = window.setTimeout(tick, every)
  }

  moveTimer = window.setTimeout(tick, first)

  return () => {
    disposed = true
    window.clearTimeout(moveTimer)
    window.clearTimeout(wrapTimer)
    win.removeEventListener('wheel', onManualInteract)
    win.removeEventListener('pointerdown', onManualInteract)
    win.removeEventListener('touchstart', onManualInteract)
  }
}
