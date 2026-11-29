<template>
  <svg v-if="channel === 'bestore'" viewBox="0 0 110 32" height="30" aria-label="良品铺子">
    <rect x="0" y="1" width="30" height="30" rx="5" fill="#E4002B" />
    <text x="15" y="23" text-anchor="middle" font-size="20" font-weight="700" font-family="'Microsoft YaHei',sans-serif" fill="#FFFFFF">良</text>
    <text x="37" y="15.5" font-size="15" font-weight="700" font-family="'Microsoft YaHei',sans-serif" fill="#E4002B" letter-spacing="0.6">良品铺子</text>
    <text x="37.6" y="26.5" font-size="6.4" font-weight="700" font-family="Arial,sans-serif" fill="#E4002B" letter-spacing="1.7">BESTORE</text>
  </svg>
  <svg v-else-if="channel === 'yonghui'" viewBox="0 0 106 32" height="30" aria-label="永辉超市">
    <circle cx="15" cy="16" r="14" fill="#E3121E" />
    <circle cx="15" cy="16" r="11.4" fill="none" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="1.1" />
    <text x="15" y="20.8" text-anchor="middle" font-size="11.4" font-weight="700" font-family="Arial,sans-serif" fill="#FFFFFF" letter-spacing="-0.3">YH</text>
    <text x="35" y="22.6" font-size="16" font-weight="700" font-family="'Microsoft YaHei',sans-serif" fill="#E3121E" letter-spacing="1">永辉超市</text>
  </svg>
  <svg v-else-if="channel === 'sams'" viewBox="0 0 120 32" height="30" aria-label="山姆会员商店">
    <path d="M16 3 L29 16 L16 29 L3 16 Z" fill="#0067B1" />
    <text x="16" y="14.6" text-anchor="middle" font-size="6.6" font-style="italic" font-family="Georgia,'Times New Roman',serif" fill="#FFFFFF">Sam&#39;s</text>
    <text x="16" y="21.4" text-anchor="middle" font-size="3.6" font-weight="700" font-family="Arial,sans-serif" fill="#FFFFFF" letter-spacing="0.4">CLUB</text>
    <text x="36" y="15.4" font-size="13" font-weight="700" font-family="'Microsoft YaHei',sans-serif" fill="#0067B1" letter-spacing="0.3">山姆会员商店</text>
    <text x="36.4" y="27" font-size="8.6" font-style="italic" font-family="Georgia,'Times New Roman',serif" fill="#0F6FB8">Sam&#39;s CLUB</text>
  </svg>
  <svg v-else-if="channel === 'hema'" viewBox="0 0 106 32" height="30" aria-label="盒马鲜生">
    <g fill="#2E63A8">
      <ellipse cx="15" cy="19.4" rx="11.6" ry="10" />
      <circle cx="6.8" cy="10.6" r="3.9" />
      <circle cx="23.2" cy="10.6" r="3.9" />
    </g>
    <ellipse cx="15" cy="24" rx="7.2" ry="4.6" fill="#FFFFFF" fill-opacity=".93" />
    <circle cx="10.8" cy="14.6" r="1.85" fill="#FFFFFF" /><circle cx="19.2" cy="14.6" r="1.85" fill="#FFFFFF" />
    <circle cx="11" cy="14.9" r="1" fill="#12305A" /><circle cx="19.4" cy="14.9" r="1" fill="#12305A" />
    <circle cx="12.7" cy="23.4" r="1.05" fill="#12305A" /><circle cx="17.3" cy="23.4" r="1.05" fill="#12305A" />
    <text x="33" y="22.6" font-size="16" font-weight="700" font-family="'Microsoft YaHei',sans-serif" letter-spacing="0.4"><tspan fill="#2E63A8">盒</tspan><tspan fill="#17253F">马鲜生</tspan></text>
  </svg>
</template>

<script setup lang="ts">
import type { ChannelKey } from '../types'

defineProps<{
  channel: ChannelKey
}>()
</script>
