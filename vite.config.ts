import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import AutoImport from 'unplugin-auto-import/vite';
import Components from 'unplugin-vue-components/vite';
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers';
import { fileURLToPath, URL } from 'node:url';
import { createUavHistoryRoute } from './server/uav-history-route.mjs';

export default defineConfig(({ command }) => ({
  // 相对基址：产物可部署到任意子路径（如 /hssite/），无需改构建配置
  base: './',
  plugins: [
    command === 'serve' && {
      name: 'uav-history-dev',
      configureServer(server) {
        const route = createUavHistoryRoute(loadEnv('uav-history', server.config.root, 'UAV_'));
        server.middlewares.use((req, res, next) => {
          if (req.url === '/uav-history/random') void route.handle(req, res);
          else next();
        });
        server.httpServer?.once('close', route.close);
      },
    },
    vue(),
    // Element Plus 按需引入：只打包实际用到的组件与样式
    AutoImport({
      resolvers: [ElementPlusResolver()],
      dts: 'src/types/auto-imports.d.ts',
    }),
    Components({
      resolvers: [ElementPlusResolver()],
      dirs: [],
      dts: 'src/types/components.d.ts',
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // 以下 server 配置仅本地开发生效，不会打进生产产物，也不被正式包依赖。
  // 生产环境若需同源反代，请在部署侧配置并在 dist/config.js 中填写对应前缀：
  //   /apihs/    → 黄鳝一张图接口
  //   /cockpit/  → 省门户
  //   /uav-live/ → 无人机 HTTP-FLV 直播流
  //   /uav-history/ → 无人机历史视频服务
  ...(command === 'serve'
    ? {
        server: {
          port: 5277,
          strictPort: true,
          proxy: {
            '/uav-live': {
              target: 'https://www.threebluebird.com:6080',
              changeOrigin: true,
              rewrite: (path: string) => path.replace(/^\/uav-live/, ''),
            },
          },
        },
      }
    : {}),
  build: { outDir: 'dist', sourcemap: false, chunkSizeWarningLimit: 2000 },
}));
