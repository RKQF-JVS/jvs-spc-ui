<script setup lang="ts">
import { JvsDynamicDesign } from 'jvs-dynamic-portal-ui'

// 自定义卡片定义列表（拖拽侧边栏展示的数据）
// 如需扩展 SPC 业务卡片，在此注册组件元数据并在插槽中渲染
const customComponents: any[] = []
</script>

<template>
  <jvs-dynamic-design :customComponents="customComponents">
    <!-- 渲染自定义业务卡片组件，使用组件类型作为插槽名称 -->
  </jvs-dynamic-design>
</template>

<style scoped lang="scss">
</style>
