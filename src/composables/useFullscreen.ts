export function useFullscreen() {
  function enter() {
    const el = document.documentElement;
    if (!document.fullscreenElement) el.requestFullscreen?.();
  }
  function exit() {
    if (document.fullscreenElement) document.exitFullscreen?.();
  }
  function toggle() {
    document.fullscreenElement ? exit() : enter();
  }
  return { enter, exit, toggle };
}
