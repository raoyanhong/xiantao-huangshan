import { createRouter, createWebHashHistory } from 'vue-router';
import { SEGMENTS } from '@/modules/chain-nav/config';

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

export default router;
