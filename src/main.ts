import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import './styles/prototype.css';
import './styles/panel-shell.css';
import './styles/cockpit-skin.css';
import './styles/element-theme.css';
import './styles/dark-theme.css';

const app = createApp(App);
app.use(createPinia());
app.use(router);
app.mount('#app');
