/**
 * 纵向逐卡停顿滚动（专家团队 / 水质站点复用）。
 * 轨道内放两份相同内容：滚过第一份后立即无过渡归零，实现无缝循环；
 * hover 暂停；返回清理函数。
 */
export function startVerticalStepScroll(win: HTMLElement, every: number, first: number): () => void {
  let index = 0
  let moveTimer: number | undefined
  let resetTimer: number | undefined
  let disposed = false

  const track = () => win.firstElementChild as HTMLElement | null

  const initial = track()
  if (!initial) return () => undefined
  initial.style.transition = 'none'
  initial.style.transform = 'translateY(0)'

  const tick = () => {
    if (disposed) return
    const el = track()
    if (!el) return
    if (win.matches(':hover')) {
      moveTimer = window.setTimeout(tick, 600)
      return
    }
    const total = el.children.length / 2
    const rowHeight = (el.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0
    if (!total || !rowHeight) {
      moveTimer = window.setTimeout(tick, 600)
      return
    }
    index += 1
    el.style.transition = 'transform .65s ease-in-out'
    el.style.transform = `translateY(-${index * rowHeight}px)`
    if (index >= total) {
      resetTimer = window.setTimeout(() => {
        const current = track()
        if (current) {
          current.style.transition = 'none'
          current.style.transform = 'translateY(0)'
        }
        index = 0
      }, 700)
    }
    moveTimer = window.setTimeout(tick, every)
  }

  moveTimer = window.setTimeout(tick, first)

  return () => {
    disposed = true
    window.clearTimeout(moveTimer)
    window.clearTimeout(resetTimer)
  }
}
