<template>
  <el-drawer
    v-model="drawer"
    :modal="modal"
    :showClose="showClose"
    :direction="direction"
    :size="getSize"
    :before-close="handleClose"
    :modal-class="modalClass"
  >
    <template #header>
      <div class="userInfo-title">个人中心</div>
      <svg class="userInfo-close" v-if="!showClose" @click="handleClose">
        <use xlink:href="#jvs-public-danchuangguanbi1"></use>
      </svg>
    </template>
    <template #default>
      <div class="user-info-body">
        <!-- 用户信息卡片 -->
        <div class="user-info-box">
          <div class="user-info-bg"></div>
          <img
            :src="userStore.userInfo.headImg ? userStore.userInfo.headImg : userImg"
            class="header-img"
          />
          <div class="info">
            <el-text truncated class="user-tenant-name">
              {{ userStore.tenantInfo?.name }}
            </el-text>
            <el-text truncated class="user-name">{{ userStore.userInfo.realName }}</el-text>
          </div>
        </div>
        <!-- 设置与退出 -->
        <div class="seeting-logout-box">
          <div class="setting-button button" @click="handleSetting()">
            <span>账户设置</span>
            <svg class="userInfo-close">
              <use xlink:href="#jvs-public-zhanghushezhi"></use>
            </svg>
          </div>
          <div class="logout-button button" @click="handleLogout()">
            <span>退出登录</span>
            <svg class="userInfo-close">
              <use xlink:href="#jvs-public-tuichudenglu"></use>
            </svg>
          </div>
        </div>
        <!-- 租户切换 -->
        <div class="tenant-box">
          <div class="tenant-title">切换租户</div>
          <div class="tenant-body">
            <div class="tenant-lists">
              <el-scrollbar max-height="calc(100vh - 336px)">
                <div
                  class="tenant-item"
                  v-for="(item, index) in tenantsList"
                  :key="index"
                  :class="[item.id == userStore.userInfo.tenantId && 'active']"
                  @click="handleChangeTenant(item)"
                >
                  <div class="tenant-name">
                    <el-tooltip effect="light" placement="bottom" :content="item.shortName || item.name">
                      <span>{{ item.shortName || item.name }}</span>
                    </el-tooltip>
                  </div>
                  <div class="tenant-check">
                    <svg class="check-icon" v-if="item.id == userStore.userInfo.tenantId">
                      <use xlink:href="#jvs-public-xuanzhong"></use>
                    </svg>
                  </div>
                </div>
              </el-scrollbar>
            </div>
          </div>
        </div>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, computed, toRefs, reactive } from 'vue'
import { useUserInfoStore } from '@/store/userInfo'
import userImg from '@/assets/common/user.png'
import { useRouter, useRoute } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { changeTenant } from '@/api/auth.ts'
import { getTenants, handleLogOut } from '@/api/common.ts'
import { openUrl } from '@/util/common'
import { getStore } from '@/util/store'

const userStore = useUserInfoStore()
const router = useRouter()
const route = useRoute()

const props = defineProps({
  direction: {
    type: String,
    default: 'rtl',
  },
  hasModal: {
    type: Boolean,
    default: true,
  },
  showClose: {
    type: Boolean,
    default: false,
  },
  width: {
    type: [Number, String],
    default: '360px',
  },
})

defineExpose({
  open,
})

const { drawer } = toRefs(
  reactive({
    drawer: false,
  }),
)

const userInfoType = ref('userInfo')
const tenantsList = ref([])

const modal = computed(() => props.hasModal)
const modalClass = computed(() => 'userInfo-modal')
const getSize = computed(() => props.width)

/**
 * 获取租户列表
 */
function getTenantList() {
  getTenants().then((res) => {
    if (res.data && res.data?.code === 0) {
      tenantsList.value = res.data.data || []
    }
  })
}

function open() {
  drawer.value = true
  getTenantList()
}

function handleClose() {
  userInfoType.value = 'userInfo'
  drawer.value = false
}

/**
 * 账户设置（跳转外部用户中心）
 */
function handleSetting() {
  const str = getStore({ name: 'login_domain' }).userInfoUrl
  openUrl(str, '_blank')
}

/**
 * 退出登录
 */
function handleLogout() {
  const loginUrl = getStore({ name: 'login_domain' }).loginUrl
  ElMessageBox.confirm('即将退出系统, 是否继续?', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      handleLogOut().then(async (res) => {
        if (res.data?.code === 0) {
          userStore.LogOut().then(() => {})
          const str = `${loginUrl}?callBackUrl=${encodeURIComponent(encodeURIComponent(window.location.href))}`
          openUrl(str, '_self')
        }
      })
    })
    .catch(() => {})
}

/**
 * 切换租户
 */
function handleChangeTenant(item) {
  changeTenant(item.id).then((res) => {
    if (res.data?.code === 0) {
      userStore.batchSetStore(res.data.data)
      userStore.setTenantInfo(res.data.data.userDto.tenant)
      userStore.setTenantId(res.data.data.userDto.tenantId)
      userStore.setUserInfo(res.data.data.userDto)
      setTimeout(() => {
        location.reload()
      }, 100)
    }
  })
}
</script>

<style lang="scss">
.userInfo-modal {
  background-color: transparent !important;
  .el-drawer {
    box-shadow: -5px 0px 10px 0px rgba(54, 59, 76, 0.1) !important;
    .el-drawer__header {
      margin-bottom: 24px;
      padding: 24px 24px 0px;
      box-sizing: border-box;
    }
    .el-drawer__body {
      padding: 0px !important;
      box-sizing: border-box;
    }
    .userInfo-title {
      font-size: 20px;
      color: #363b4c;
      @include SourceHanSansCN-Bold;
    }
    .userInfo-close {
      width: 16px;
      height: 16px;
      cursor: pointer;
      color: #575e73;
    }
    .user-info-body {
      .user-info-box {
        height: 104px;
        padding: 24px !important;
        box-sizing: border-box;
        position: relative;
        display: flex;
        align-items: center;
        .user-info-bg {
          position: absolute;
          width: 100%;
          height: 100%;
          background-image: url('@/assets/images/userInfoBg.png');
          left: 0px;
          top: 0px;
          z-index: 0;
        }
        .header-img {
          min-width: 56px;
          min-height: 56px;
          width: 56px;
          height: 56px;
          border-radius: 10px;
          overflow: hidden;
        }
        .info {
          margin-left: 16px;
          overflow: hidden;
          z-index: 1;
          .user-tenant-name {
            display: block;
            color: #363b4c;
            font-size: 16px;
            @include SourceHanSansCN-Bold;
            margin-bottom: 4px;
          }
          .user-name {
            display: block;
            color: #363b4c;
            font-size: 14px;
            @include SourceHanSansCN-Regular;
          }
        }
      }
      .seeting-logout-box {
        padding: 0px 24px;
        margin-top: 8px;
        margin-bottom: 24px;
        display: flex;
        .button {
          padding: 16px;
          box-sizing: border-box;
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 150px;
          height: 48px;
          border-radius: 6px;
          background-color: #f5f6f7;
          cursor: pointer;
          color: #363b4c;
          font-size: 14px;
          @include SourceHanSansCN-Regular;
          &:hover {
            background-color: #eeeff0;
          }
        }
        .button + .button {
          margin-left: 16px;
        }
      }
      .tenant-box {
        padding: 0px 24px 24px;
        box-sizing: border-box;
        .tenant-title {
          color: #3d3d3d;
          font-size: 16px;
          @include SourceHanSansCN-Bold;
        }
        .tenant-body {
          margin-top: 8px;
          background: #f5f6f7;
          border-radius: 6px;
          padding: 12px 0px;
          box-sizing: border-box;
          .tenant-item {
            padding: 12px 8px;
            margin: 0px 8px;
            box-sizing: border-box;
            height: 64px;
            display: flex;
            border-radius: 6px;
            align-items: center;
            cursor: pointer;
            .tenant-name {
              @include SourceHanSansCN-Regular;
              font-size: 14px;
              color: #363b4c;
              width: calc(100% - 76px);
              text-overflow: ellipsis;
              white-space: nowrap;
              overflow: hidden;
              margin-right: 4px;
            }
            .tenant-check {
              width: 16px;
              height: 16px;
              .check-icon {
                width: 16px;
                height: 16px;
              }
            }
            &:hover {
              background: #eeeff0;
            }
          }
        }
        .active {
          background-color: #e4edff !important;
        }
      }
    }
  }
}
</style>
