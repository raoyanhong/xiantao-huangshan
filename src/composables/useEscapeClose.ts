import { onBeforeUnmount, watch, type Ref } from 'vue';

/**
 * 弹框 Esc 关闭：Element Plus 的焦点陷阱在 #stage 缩放容器内没有接管键盘事件，
 * 这里补一层 window 级监听，保证与改造前自研弹框的 Esc 关闭行为一致。
 */
export function useEscapeClose(open: Ref<boolean>, close: () => void) {
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' || event.key === 'Esc') close();
  };

  watch(
    open,
    value => {
      if (value) window.addEventListener('keydown', onKeydown);
      else window.removeEventListener('keydown', onKeydown);
    },
    { immediate: true },
  );

  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
}
