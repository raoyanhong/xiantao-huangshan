<template>
  <header class="navbar-header">
    <div class="header-left">
      <button
        class="header-button back-button"
        type="button"
        title="返回首页"
        aria-label="返回首页"
        @click="goHome"
      >
         <el-icon><Back /></el-icon>
        <span>返回</span>
      </button>
      <div class="header-clock">
        <el-icon color="#EAF6FF"><Clock /></el-icon>
        <time :datetime="clock">{{ clock }}</time>
      </div>
    </div>

    <div class="header-brand">
      <img class="header-logo" :src="logoUrl" alt="" aria-hidden="true" />
      <h1 class="title-link">黄鳝产业监管一张图</h1>
    </div>

    <div class="head-right">
      <button
        class="header-button theme-toggle"
        type="button"
        :title="isDark ? '切换浅色主题' : '切换深色主题'"
        :aria-label="isDark ? '切换浅色主题' : '切换深色主题'"
        @click="toggleTheme"
      >
        <el-icon><Sunny v-if="isDark" /><Moon v-else /></el-icon>
      </button>
      <button
        class="header-button resource-button"
        type="button"
        title="资源全景"
        aria-label="资源全景"
        @click="emit('resource-overview')"
      >
        <el-icon><Menu /></el-icon>
        <span>资源全景</span>
      </button>
      <el-dropdown trigger="click" placement="bottom-end">
        <button class="header-button user-button" type="button" :aria-label="isLoggedIn ? '用户菜单' : '未登录'">
          <el-icon><UserFilled /></el-icon>
          <span>{{ userName }}</span>
          <el-icon class="dropdown-arrow"><ArrowDown /></el-icon>
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item>
              <button class="portal-link" type="button" @click="emit('portal')">返回综合门户</button>
            </el-dropdown-item>
            <el-dropdown-item v-if="isLoggedIn" divided>
              <button class="portal-link logout-link" type="button" @click="logout">退出登录</button>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowDown, Back, Clock, Menu, Moon, Sunny, UserFilled } from '@element-plus/icons-vue';
import { useThemeStore } from '@/stores/theme';
import { useAuthStore } from '@/stores/auth';
import { logoutSso } from '@/api/auth';
import logoLight from '@/assets/image/home/header-logo.png';
import logoDark from '@/assets/image/home/header-logo-dark.png';

const emit = defineEmits<{
  'theme-change': [mode: 'light' | 'dark'];
  /** 资源全景：打开图层管理面板 */
  'resource-overview': [];
  portal: [];
}>();

const router = useRouter();
const theme = useThemeStore();
const auth = useAuthStore();
const isDark = computed(() => theme.mode === 'dark');
const logoUrl = computed(() => (isDark.value ? logoDark : logoLight));
const userName = computed(() => auth.user?.name?.trim() || '未登录');
/** 已登录判据：拿到有效用户信息。未登录时不提供退出入口。 */
const isLoggedIn = computed(() => Boolean(auth.user?.name?.trim()));

async function logout() {
  const ok = await logoutSso();
  if (!ok) {
    window.alert('退出失败，请重试');
    return;
  }
  // 本服务会话已清，刷新后由首屏鉴权判定（401 自动回登录页）；前端不跳认证中心。
  window.location.reload();
}

const formatClock = () =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date());

const clock = ref(formatClock());
const clockTimer = window.setInterval(() => {
  clock.value = formatClock();
}, 1000);
onBeforeUnmount(() => window.clearInterval(clockTimer));

function goHome() {
  void router.push('/');
}

function toggleTheme() {
  theme.toggle();
  emit('theme-change', theme.mode);
}
</script>

<style>
@font-face {
  font-family: YouSheBiaoTiHei;
  src: url('/assets/fonts/YouSheBiaoTiHei.ttf') format('truetype');
  font-display: swap;
}

/* 页头：1920×96 设计坐标，波浪底图自带中央黄色标签 */
.navbar-header {
  height: 96px;
  background: url('../../assets/theme/header-wave.png') center top / 100% 100% no-repeat;
}

.header-left,
.head-right {
  position: absolute;
  bottom: 0;
  display: flex;
  align-items: flex-end;
  z-index: 2;
}
.header-left {
  left: 24px;
  gap: 18px;
}
.head-right {
  right: 24px;
  gap: 8px;
}

.header-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 12px;
  border: none;
  border-radius: 2px;
  background: linear-gradient(180deg, #FFFFFF 0%, #CBE5F8 100%);
  color: #164387;
  font: inherit;
  font-size: 20px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}
.header-button .el-icon {
  font-size: 21px;
}
.header-button:hover {
  filter: brightness(1.08);
}
.back-button {
  padding: 0 14px;
}
.theme-toggle {
  width: 44px;
  padding: 0;
}
.user-button .dropdown-arrow {
  margin-left: 5px;
  font-size: 16px;
}

.header-clock {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #EAF6FF;
  font-size: 20px;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  font-family: Bebas, sans-serif;
}
.header-clock .el-icon {
  font-size: 22px;
}

.header-brand {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 12px;
  z-index: 2;
}
.navbar-header .header-logo {
  display: block;
  width: 69px;
  height: 50px;
  flex: none;
}
.navbar-header .title-link {
  position: static;
  left: auto;
  right: auto;
  top: auto;
  width: auto;
  margin: 0;
  font-family: YouSheBiaoTiHei, Youshe, 'Microsoft YaHei', sans-serif;
  font-size: 50px;
  font-style: normal;
  font-weight: 400;
  line-height: 1.1;
  letter-spacing: 1px;
  color: #164387;
  background: none;
  text-shadow: none;
  white-space: nowrap;
  cursor: default;
}

.navbar-header .head-right .el-dropdown {
  display: inline-flex;
}
.portal-link {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.user-button span {
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.logout-link {
  color: var(--el-color-danger);
}

/* 深色：保留同一张波浪图，叠加深色蒙层后再显示浅色前景 */
body.dark .navbar-header {
  background: url('../../assets/theme/header-wave.png') center top / 100% 100% no-repeat var(--bg);
}
body.dark .navbar-header::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  background: linear-gradient(180deg, rgba(4, 26, 51, 0.72), rgba(6, 39, 72, 0.86));
  pointer-events: none;
}
body.dark .navbar-header .header-button {
  border-color: #1b5a93;
  background: var(--tab);
  color: #d9eeff;
}
body.dark .navbar-header .header-clock {
  color: #d9eeff;
}
body.dark .navbar-header .title-link {
  background-image: linear-gradient(180deg, #afccfb 25.45%, #ffffff 76.36%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
}
</style>
