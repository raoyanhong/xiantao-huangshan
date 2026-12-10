import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import { useThemeStore } from './stores/theme';
import { useAuthStore } from './stores/auth';
import { redirectToSsoLogin } from './api/auth';
import './styles/prototype.css';
import './styles/panel-shell.css';
import './styles/cockpit-skin.css';
import './styles/element-theme.css';
import './styles/dark-theme.css';

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);
const theme = useThemeStore(pinia);
theme.setTheme(theme.mode);

// 首屏先校验仙政通权限，无权限直接跳登录，不挂载应用（避免闪现受保护内容）。
// 校验结果缓存到 store，后续路由守卫复用，不会重复请求。
const auth = useAuthStore(pinia);
auth.ensureChecked().then(allowed => {
  if (!allowed) {
    redirectToSsoLogin();
    return;
  }
  app.use(router);
  app.mount('#app');
});
