import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import { useThemeStore } from './stores/theme';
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
app.use(router);
app.mount('#app');
