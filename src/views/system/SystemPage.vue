<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router'

const router = useRouter()
const route = useRoute()

interface MenuItem {
  label: string
  path: string
  icon: string
}

// 左侧菜单列表
const menuList: MenuItem[] = [
  { label: '组件管理', path: '/system/component', icon: 'Grid' },
  { label: '默认首页', path: '/system/defaultHome', icon: 'HomeFilled' },
  { label: '消息模板', path: '/system/messageTemplate', icon: 'Message' },
]

function handleMenuClick(item: MenuItem) {
  if (route.path !== item.path) {
    router.push(item.path)
  }
}
</script>

<template>
  <div class="system-page">
    <!-- 左侧菜单 -->
    <div class="page-left-container">
      <div class="page-left-top">
        <div class="page-left-title">
          <div class="name">系统管理</div>
        </div>
      </div>
      <div class="page-menu-box">
        <el-scrollbar>
          <div
            v-for="item in menuList"
            :key="item.path"
            class="custom-menu-item"
            :class="{ 'custom-menu-item-active': route.path === item.path }"
            @click="handleMenuClick(item)"
          >
            <el-icon class="menu-icon"><component :is="item.icon" /></el-icon>
            <span class="menu-label">{{ item.label }}</span>
          </div>
        </el-scrollbar>
      </div>
    </div>
    <!-- 右侧内容（子路由出口） -->
    <div class="page-right-container">
      <router-view></router-view>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@import '@/styles/mixin.scss';

.system-page {
  display: flex;
  width: 100%;
  height: 100%;
  background: #f5f6f7;
  overflow: hidden;
}

/* 左侧菜单容器（对齐 SpcWorkbench 侧栏设计） */
.page-left-container {
  width: 240px;
  height: 100%;
  background: #f5f6f7;
  border-right: 1px solid #eeeff0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex-shrink: 0;

  .page-left-top {
    padding: 12px 16px 0;
    display: flex;
    flex-direction: column;
    margin-bottom: 8px;

    .page-left-title {
      display: flex;
      align-items: center;
      justify-content: space-between;

      .name {
        font-size: 16px;
        @include SourceHanSansCN-Bold;
        color: #363b4c;
      }
    }
  }

  .page-menu-box {
    flex: 1;
    overflow: hidden;
    padding: 8px 12px;
  }

  .custom-menu-item {
    height: 36px;
    border-radius: 4px;
    cursor: pointer;
    display: flex;
    align-items: center;
    padding: 0 16px;
    margin-bottom: 4px;
    color: var(--jvs-text-color);
    font-size: 14px;
    transition: all 0.2s;

    .menu-icon {
      width: 14px;
      height: 14px;
      margin-right: 8px;
      font-size: 14px;
    }

    &:hover {
      background: var(--jvs-menu-background);
      color: var(--jvs-primary-color);
    }
  }

  .custom-menu-item-active {
    background: var(--jvs-menu-background);
    color: var(--jvs-primary-color);
  }
}

/* 右侧内容区 */
.page-right-container {
  flex: 1;
  height: 100%;
  overflow: auto;
  background: #fff;
}
</style>
