<script setup lang="ts">
import { computed } from 'vue'
import { JvsDynamicGrid } from 'jvs-dynamic-portal-ui'

// 权限控制：是否拥有首页管理权限（控制"管理"按钮显示）
const managePermission = computed(() => {
  return true
})
</script>

<template>
  <jvs-dynamic-grid :managePermission="managePermission">
    <!-- 渲染自定义业务卡片组件，使用组件类型作为插槽名称 -->
  </jvs-dynamic-grid>
</template>

<style scoped lang="scss">
</style>
