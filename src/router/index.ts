import { createRouter, createWebHashHistory } from 'vue-router';
import { SEGMENTS } from '@/modules/chain-nav/config';
import { useAuthStore } from '@/stores/auth';
import { redirectToSsoLogin } from '@/api/auth';

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/Home/Index.vue'),
    },
    {
      path: '/topic/:key',
      name: 'topic',
      component: () => import('@/views/Topic/Index.vue'),
      beforeEnter: to =>
        SEGMENTS.some(item => item.k === String(to.params.key)) ? true : { name: 'home' },
    },
  ],
});

// 全局鉴权：每次进入系统（含首屏、路由切换）先确认仙政通权限，无权限整页跳登录页。
router.beforeEach(async () => {
  const allowed = await useAuthStore().ensureChecked();
  if (!allowed) redirectToSsoLogin();
  return allowed;
});

export default router;
