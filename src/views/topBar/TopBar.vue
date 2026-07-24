<script setup lang="ts">
import { ref, onMounted, computed, onUnmounted } from 'vue'
import { ClickOutside as vClickOutside } from 'element-plus'
import userImg from '@/assets/common/user.png'
import eventBus from '@/util/eventBus'
import { ElNotification } from 'element-plus'
import { setStore } from '@/util/store'
import { getDynamicResource, sortNavigation, getUnreadMessageCount } from '@/api/common'
import { useRouter, useRoute } from 'vue-router'
import { useUserInfoStore } from '@/store/userInfo'
import { useSocketStore } from '@/store/socket'
import NoticeDrawer from '@/views/layoutPage/components/NoticeDrawer.vue'
import UserInfoDrawer from '@/views/userInfo/UserInfoDrawer.vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserInfoStore()
const socketStore = useSocketStore()
const noticeDrawerRef = ref()
const userInfoDrawerRef = ref()

// 快捷导航
const isClickPop = ref(false)
const popVisible = ref(false)
const linkList = ref<any[]>([])
const popoverSetTimer = ref<any>(null)

// 排序抽屉
const drawerVisible = ref(false)
const sortLinkList = ref<any[]>([])
const moveTarget = ref<any>(null)
const moveSource = ref<any>(null)
const linkSortLoading = ref(false)

const isLogin = computed(() => !!userStore.userInfo.id)
const remainingCount = ref<number>(0)

onMounted(() => {
  eventBus.$on('updateRemainingCount', updateRemainingCount)
  if (isLogin.value) {
    getDynamicResourceF()
    socketStore.INIT(userStore.userInfo.id)
  }
  getUnreadMessage()
})

onUnmounted(() => {
  eventBus.$off('updateRemainingCount', updateRemainingCount)
})

/** 获取未读消息数 */
function getUnreadMessage() {
  getUnreadMessageCount().then((res) => {
    if (res.data?.code === 0) {
      remainingCount.value = res.data.data || 0
    }
  })
}

function updateRemainingCount(data: number) {
  remainingCount.value = data
}

/** 获取快捷导航 */
function getDynamicResourceF() {
  getDynamicResource().then((res) => {
    if (res.data?.code === 0) {
      linkList.value = res.data.data || []
      setStore({ name: 'linkList', content: linkList.value })
    }
  })
}

function popClick() {
  isClickPop.value = true
  popVisible.value = true
}

function onClickOutside() {
  isClickPop.value = false
  popVisible.value = false
}

function onMouseEnter() {
  if (popoverSetTimer.value) clearTimeout(popoverSetTimer.value)
  popVisible.value = true
}

function onMouseLeave() {
  popoverSetTimer.value = setTimeout(() => {
    if (!isClickPop.value) popVisible.value = false
  }, 100)
}

function openNavigation(item: any) {
  if (item.url) window.open(item.url, '_blank')
}

function openUserInfo() {
  userInfoDrawerRef.value.open()
}

function openMessage() {
  noticeDrawerRef.value.open()
}

/** 排序抽屉 */
function openDrawer() {
  sortLinkList.value = JSON.parse(JSON.stringify(linkList.value))
  drawerVisible.value = true
}

function drawerClose() {
  drawerVisible.value = false
  sortLinkList.value = []
}

function moveItemStart(item: any) {
  moveSource.value = JSON.parse(JSON.stringify(item))
}

function moveIteming(item: any) {
  moveTarget.value = JSON.parse(JSON.stringify(item))
}

function moveItemEnd() {
  if (moveTarget.value?.id != moveSource.value?.id) {
    const from = sortLinkList.value.findIndex((b: any) => b.id == moveSource.value?.id)
    if (from > -1) sortLinkList.value.splice(from, 1)
    const to = sortLinkList.value.findIndex((b: any) => b.id == moveTarget.value?.id)
    if (to > -1) sortLinkList.value.splice(to, 0, moveSource.value)
  }
  moveSource.value = null
  moveTarget.value = null
}

function linkSortSubmit() {
  for (const i in sortLinkList.value) {
    sortLinkList.value[i].sort = Number(i)
  }
  linkSortLoading.value = true
  sortNavigation(sortLinkList.value).then((res) => {
    if (res.data?.code === 0) {
      ElNotification({ title: '提示', message: '操作成功', position: 'bottom-right', type: 'success', duration: 1000 })
      drawerClose()
      getDynamicResourceF()
    }
  }).finally(() => {
    linkSortLoading.value = false
  })
}
</script>

<template>
  <div class="top-bar-box">
    <div class="top-bar-border-bottom"></div>
    <div class="top-bar-left">
      <slot name="left"></slot>
    </div>
    <div class="top-bar-right">
      <slot name="right"></slot>
      <template v-if="isLogin">
        <!-- 快捷导航 -->
        <el-popover
          :visible="popVisible"
          placement="bottom"
          :width="432"
          popper-class="quick-nav-popover"
          v-if="linkList.length != 0"
        >
          <div @mouseenter="onMouseEnter" @mouseleave="onMouseLeave">
            <div class="quick-nav-header">
              <span>快捷导航</span>
              <div class="manage-btn" @click="openDrawer">
                <svg>
                  <use xlink:href="#jvs-public-zhanghuguanli-xuanzhong"></use>
                </svg>
                <span>管理</span>
              </div>
            </div>
            <el-scrollbar max-height="548px">
              <div class="quick-nav-grid">
                <div
                  class="nav-item"
                  v-for="(item, index) in linkList"
                  :key="index"
                  @click="openNavigation(item)"
                >
                  <div class="nav-icon">
                    <img v-if="item.iconUrl" :src="item.iconUrl" />
                    <el-icon v-else :size="20"><Grid /></el-icon>
                  </div>
                  <div class="nav-name">{{ item.name }}</div>
                </div>
              </div>
            </el-scrollbar>
          </div>
          <template #reference>
            <div class="setting-icon">
              <i
                class="bar-icon jvs-public-iconfont jvs-public-xitongtiaozhuan hover-back"
                :class="{ active: isClickPop }"
                @mouseenter="onMouseEnter"
                @mouseleave="onMouseLeave"
                @click="popClick"
                v-click-outside="onClickOutside"
              ></i>
            </div>
          </template>
        </el-popover>

        <!-- 消息通知 -->
        <el-badge :value="remainingCount" class="badge-item" v-if="remainingCount > 0">
          <el-tooltip content="消息" effect="light">
            <i class="bar-icon jvs-public-iconfont jvs-public-tongzhi-wuxiaoxi hover-back" @click="openMessage()"></i>
          </el-tooltip>
        </el-badge>
        <el-tooltip content="消息" effect="light" v-else>
          <i class="bar-icon jvs-public-iconfont jvs-public-tongzhi-wuxiaoxi hover-back" @click="openMessage()"></i>
        </el-tooltip>

        <!-- 用户头像 -->
        <div class="header-img-box" @click="openUserInfo()">
          <img :src="userStore.userInfo.headImg ? userStore.userInfo.headImg : userImg" />
        </div>
      </template>
    </div>
  </div>

  <!-- 快捷导航排序抽屉 -->
  <el-drawer
    v-model="drawerVisible"
    append-to-body
    :with-header="false"
    size="360px"
    :before-close="drawerClose"
  >
    <div v-if="drawerVisible" class="sort-drawer-box">
      <div class="sort-drawer-top">
        <span>快捷导航排序</span>
        <el-icon class="close-icon" @click="drawerClose"><Close /></el-icon>
      </div>
      <div class="sort-drawer-body">
        <el-scrollbar class="sort-list">
          <div
            v-for="(item, index) in sortLinkList"
            :key="'sort-' + index"
            class="sort-item"
            :class="{ target: moveTarget && item.id == moveTarget.id }"
            draggable="true"
            @dragstart="moveItemStart(item)"
            @dragenter="moveIteming(item)"
            @dragend="moveItemEnd"
          >
            <el-icon class="drag-icon"><Rank /></el-icon>
            <div class="sort-link">
              <img v-if="item.iconUrl" :src="item.iconUrl" />
              <el-icon v-else><Grid /></el-icon>
              <span>{{ item.name }}</span>
            </div>
          </div>
        </el-scrollbar>
        <div class="sort-footer">
          <el-button type="primary" :loading="linkSortLoading" @click="linkSortSubmit">确定</el-button>
          <el-button @click="drawerClose">取消</el-button>
        </div>
      </div>
    </div>
  </el-drawer>

  <notice-drawer ref="noticeDrawerRef"></notice-drawer>
  <user-info-drawer ref="userInfoDrawerRef"></user-info-drawer>
</template>

<style lang="scss" scoped>
.top-bar-box {
  width: 100%;
  background: #fff;
  height: 68px;
  padding: 16px 24px 16px 0px;
  position: relative;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;

  .top-bar-border-bottom {
    position: absolute;
    top: 68px;
    left: 0;
    height: 1px;
    width: 100%;
    background: linear-gradient(90deg, #eeeff0 0%, rgba(238, 239, 240, 0) 100%);
    z-index: 1;
  }

  .top-bar-left {
    display: flex;
    align-items: center;
  }

  .top-bar-right {
    display: flex;
    align-items: center;
    grid-gap: 12px;

    .bar-icon {
      height: 32px;
      cursor: pointer;
      margin-left: 9px;
      font-size: 21px;
      color: #6f7588;
      display: flex;
      align-items: center;
      &:hover { color: #1d6bf5; }
      &:nth-of-type(1) { margin-left: 0px !important; }
    }

    .active {
      color: #1d6bf5;
    }

    .badge-item {
      display: flex;
      align-items: center;
    }

    .header-img-box {
      width: 36px;
      height: 36px;
      border-radius: 6px;
      overflow: hidden;
      margin-left: 8px;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(54, 59, 76, 0.05);
      transition: box-shadow 0.2s ease-in-out;
      &:hover { box-shadow: 0 4px 12px rgba(30, 111, 255, 0.15); }
      img { width: 100%; height: 100%; object-fit: cover; cursor: pointer; }
    }
  }
}
</style>

<style lang="scss">
/* 快捷导航 Popover */
.quick-nav-popover {
  padding: 0 !important;
}
.quick-nav-header {
  margin-top: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  color: #363b4c;
  span{
    font-size: 14px;
    @include SourceHanSansCN-Bold;
  }
  .manage-btn {
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: #1E6FFF;
    span{
      margin-left: 4px;
    }
  }
  svg{
    width: 16px;
    height: 16px;
    fill: #1E6FFF;
  }
}
.quick-nav-grid {
  padding: 12px;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 2px 1px;
  .nav-item {
    width: 88px;
    height: 88px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    cursor: pointer;
    &:hover { background: #f5f6f7; }
    .nav-icon {
      margin-top: 12px;
      width: 48px;
      height: 48px;
      border-radius: 8px;
      border: 1px solid #eeeff0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #fff;
      box-sizing: border-box;
      img { width: 32px; height: 32px; }
    }
    .nav-name {
      font-size: 12px;
      line-height: 17px;
      color: #363b4c;
      text-align: center;
      width: 100%;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
      text-overflow: ellipsis;
      padding: 4px 4px 0;
    }
  }
}

/* 排序抽屉 */
.sort-drawer-box {
  height: 100%;
  overflow: hidden;
  .sort-drawer-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24px 24px 0;
    margin-bottom: 16px;
    span { font-size: 20px; font-weight: bold; color: #363b4c; }
    .close-icon { cursor: pointer; font-size: 18px; }
  }
  .sort-drawer-body {
    height: calc(100% - 70px);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .sort-list {
    flex: 1;
    padding-bottom: 12px;
    .sort-item {
      display: flex;
      align-items: center;
      margin: 0 32px;
      height: 32px;
      cursor: move;
      position: relative;
      & + .sort-item { margin-top: 12px; }
      .drag-icon { width: 16px; height: 16px; color: #909399; }
      .sort-link {
        height: 100%;
        margin-left: 8px;
        flex: 1;
        background: #f5f6f7;
        border-radius: 4px;
        padding: 0 8px;
        display: flex;
        align-items: center;
        img, .el-icon { width: 24px; height: 24px; margin-right: 8px; }
        span {
          flex: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 14px;
          color: #363b4c;
        }
      }
      &.target::after {
        content: '';
        position: absolute;
        top: -8px;
        left: 0;
        width: 100%;
        height: 1px;
        background: var(--jvs-primary-color, #1e6fff);
      }
    }
  }
  .sort-footer {
    height: 56px;
    border-top: 1px solid #eeeff0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
}
</style>
