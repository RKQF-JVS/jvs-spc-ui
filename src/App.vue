<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import watermark from '@/util/waterMark'
import { useUserInfoStore } from '@/store/userInfo'
import { getStore } from '@/util/store'
import { getLoginDomain, getTenantInfo, getUserInfo, getToken } from '@/api/common.ts'
import { openUrl } from '@/util/common'
import { getSystemInfo, getUserPermission } from '@/api/auth.ts'

const userStore = useUserInfoStore()

/**
 * 加载用户信息和租户信息
 */
const getDomainHandle = async () => {
  getUserInfo().then((res) => {
    if (res.data?.code === 0) {
      userStore.setUserInfo(res.data.data)
    }
  })
  if (!userStore.tenantInfo?.id) {
    getTenantInfo().then((res) => {
      if (res.data?.code === 0) {
        userStore.setTenantInfo(res.data.data)
      }
    })
  }
}

const isRouterAlive = ref(false)
const myInfo = ref({})

if (!userStore.tenantInfo) {
  getDomainHandle()
}

onMounted(async () => {
  // 1. 获取当前 token
  const result = await getToken()
  if (result.data?.code === 0) {
    userStore.setSessionV3(result.data.data)
    userStore.setAccessToken(result.data.data)
  }

  // 2. 获取登录域配置（含 SSO loginUrl）
  getLoginDomain().then((res) => {
    if (res.data?.code === 0) {
      userStore.setLoginDomain(res.data.data)
      // 无 token：跳转 SSO 登录页
      if (!result.data.data) {
        const str = `${res.data.data.loginUrl}?callBackUrl=${encodeURIComponent(encodeURIComponent(window.location.href))}`
        openUrl(str, '_self')
      } else {
        // 有 token：加载用户信息、权限、系统信息
        if (res.data.data.systemName) {
          document.title = res.data.data.systemName
        }
        getDomainHandle()
        getUserPermission().then((res) => {
          if (res.data?.code === 0) {
            userStore.setPermissions(res.data.data)
          }
        })
        getSystemInfo().then((res) => {
          if (res.data?.code === 0) {
            userStore.setSystemInfo(res.data.data)
          }
        })
      }
    }
  })

  myInfo.value = getStore({ name: 'userInfo' }) || {}

  nextTick(() => {
    isRouterAlive.value = true
    // 用户名水印
    if (window.self == window.top) {
      const tenantInfo = getStore({ name: 'tenantInfo' }) || {}
      if (tenantInfo.watermark && (myInfo.value.realName || myInfo.value.accountName)) {
        watermark.set(myInfo.value.realName || myInfo.value.accountName)
      } else {
        watermark.clear()
      }
    }
  })
})
</script>

<template>
  <div class="basic-cont-box">
    <router-view v-if="isRouterAlive" />
  </div>
</template>

<style scoped lang="scss">
.basic-cont-box {
  position: relative;
  height: 100%;
  box-sizing: border-box;
}
</style>
