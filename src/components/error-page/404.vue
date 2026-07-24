<template>
  <div class="error-page">
    <div class="error-content">
      <h1>404</h1>
      <p>抱歉，您访问的页面不存在</p>
      <el-button type="primary" @click="goHome">返回首页</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
const router = useRouter()
function goHome() {
  router.push('/')
}
</script>

<style lang="scss" scoped>
.error-page {
  width: 100%;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f6f7;
  .error-content {
    text-align: center;
    h1 {
      font-size: 80px;
      color: var(--jvs-primary-color);
      margin-bottom: 16px;
    }
    p {
      font-size: 16px;
      color: #6f7588;
      margin-bottom: 24px;
    }
  }
}
</style>
