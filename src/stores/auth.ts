/** 仙政通登录态：一次会话只校验一次，路由切换复用结果，避免重复请求 /sso/user。 */
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { checkSsoPermission, type SsoUser } from '@/api/auth';

export const useAuthStore = defineStore('auth', () => {
  const checked = ref(false);
  const authorized = ref(false);
  const user = ref<SsoUser | null>(null);
  let pending: Promise<boolean> | null = null;

  /** 返回是否放行；未启用鉴权（dev）视为放行。 */
  function ensureChecked(): Promise<boolean> {
    if (checked.value) return Promise.resolve(authorized.value);
    if (pending) return pending;

    pending = (async () => {
      const result = await checkSsoPermission();
      if (result.authorized) {
        user.value = result.user;
        authorized.value = true;
      } else {
        // disabled = dev 构建跳过鉴权；其余为真实无权限
        authorized.value = result.reason === 'disabled';
      }
      checked.value = true;
      return authorized.value;
    })().finally(() => {
      pending = null;
    });

    return pending;
  }

  return { checked, authorized, user, ensureChecked };
});
