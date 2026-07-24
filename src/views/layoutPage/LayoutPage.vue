<template>
  <div class="layout-page">
    <!-- 使用统一的 topBar 组件，并将 Logo 与横向菜单渲染在左侧插槽中 -->
    <topBar>
      <template #left>
        <div class="top-bar-left-slot">
          <!-- 系统 Logo 区域 -->
          <div class="logo-box">
            <div class="logo-image" @click="goHome()">
              <img :src="logoImg" alt=""/>
            </div>
          </div>
          <!-- 自定义横向主菜单，替代原 el-menu 从而对齐 rules-ui 的样式 -->
          <div class="nav-page-box">
            <div
              v-for="(item, index) in navBar"
              :key="index"
              class="nav-item"
              :class="[currentVal.indexOf(item.type) > -1 && 'nav-item-active']"
              @click="goItemPath(item)"
            >
              {{ item.label }}
            </div>
          </div>
        </div>
      </template>
    </topBar>

    <!-- 主页面内容渲染区域 -->
    <div class="layout-content">
      <router-view></router-view>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import topBar from '@/views/topBar/TopBar.vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserInfoStore } from '@/store/userInfo'
import Logo from '/jvs-ui-public/img/logo.png'

// 业务用途：租户和系统级 Logo 加载
const userStore = useUserInfoStore()
const logoImg = computed(() => {
  return userStore.system_info?.logo || Logo
})

const router = useRouter()
const route = useRoute()

// 业务用途：系统横向主菜单项定义
const navBarList = [
  {
    label: '首页',
    type: 'home',
    value: '/home',
    path: '/home/index',
  },
  {
    label: '检测中心',
    type: 'workbench',
    value: '/workbench',
    path: '/workbench',
  },
  {
    label: '处理中心',
    type: 'abnormal',
    value: '/abnormal',
    path: '/abnormal',
  },
  {
    label: '系统管理',
    type: 'system',
    value: '/system',
    path: '/system',
  },
]

const navBar = computed(() => {
  return navBarList
})

// 业务用途：根据当前路由路径，智能识别当前激活的菜单高亮项
const currentVal = computed(() => {
  const path = route.path
  if (path.startsWith('/home')) return 'home'
  if (path.startsWith('/inspection')) return 'workbench'
  if (path.startsWith('/abnormal')) return 'abnormal'
  if (path.startsWith('/system')) return 'system'
  return path
})

// 业务用途：点击 Logo 返回默认首页
function goHome() {
  router.push({
    path: '/home/index',
  })
}

// 业务用途：点击菜单项进行路由跳转
function goItemPath(item: any) {
  router.push({
    path: item.path,
  })
}
</script>

<style lang="scss" scoped>
/* 业务用途：内容展示区域容器高度自适应计算 */
.layout-content {
  width: 100%;
  height: calc(100vh - 50px);
  overflow: auto;
  //background: var(--jvs-background);
}
</style>

<style lang="scss">
/* ==========================================================================
   对齐 jvs-rules-ui 风格的横向菜单栏和 Logo 框架样式
   业务用途：统一顶部左侧 Logo 容器大小以及主菜单清透蓝色底纹高亮过渡效果
   ========================================================================== */
.top-bar-left-slot {
  display: flex;

  .logo-box {
    width: 240px;
    height: 68px;
    background: linear-gradient(180deg, #f5f6f7 0%, rgba(245, 246, 247, 0) 100%);
    display: flex;
    align-items: center;
    justify-content: center;

    img {
      width: 90%;
    }

    .logo-image {
      display: block;
      width: 200px;
      height: 50px;
      overflow: hidden;
      cursor: pointer;
      background-size: contain;
      background-repeat: no-repeat;
      background-position: 50%;
    }
  }

  .nav-page-box {
    background: linear-gradient(180deg, #f5f6f7 0%, rgba(245, 246, 247, 0) 100%);
    display: flex;

    .nav-item {
      color: #363b4c;
      font-size: 14px;
      padding: 24px;
      cursor: pointer;
      transition: color 0.2s ease-in-out;

      &:hover {
        color: var(--jvs-primary-color, #1e6fff);
      }
    }

    .nav-item-active {
      background: linear-gradient(180deg, #e4edff 0%, rgba(228, 237, 255, 0) 100%);
      color: #1e6fff;
      font-size: 14px;
    }
  }
}
</style>

