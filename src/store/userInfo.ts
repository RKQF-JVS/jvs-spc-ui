import { defineStore } from 'pinia'
import { getStore, removeStore, setStore, removeItemAll } from '@/util/store'
import type { LoginDomain, SystemInfo, UserInfoState } from './types'

export const useUserInfoStore = defineStore('userInfo', {
  state: (): UserInfoState => ({
    userInfo: getStore({ name: 'userInfo' }) || {},
    tenantInfo: getStore({ name: 'tenantInfo' }),
    access_token: getStore({ name: 'access_token' }) || '',
    login_domain: getStore({ name: 'login_domain' }) || {},
    system_info: getStore({ name: 'system_info' }) || {},
    refresh_token: getStore({ name: 'refresh_token' }) || '',
    tenantId: getStore({ name: 'tenantId' }) || '',
    jti: getStore({ name: 'jti' }) || '',
    expires_in: getStore({ name: 'expires_in' }) || '',
    roles: getStore({ name: 'roles' }) || [],
    permissions: getStore({ name: 'permissions' }) || [],
    switchTenant: getStore({ name: 'switchTenant' }) || false,
    sessionV3: getStore({ name: 'sessionV3' }) || '',
  }),
  getters: {
    getAccessToken: (state) => {
      return state.access_token
    },
  },
  actions: {
    setSessionV3(val: string) {
      this.sessionV3 = val
      setStore({ name: 'sessionV3', content: val, type: 'session' })
    },
    setPermissions(permissions: string[]) {
      setStore({ name: 'permissions', content: permissions, type: 'session' })
      this.permissions = permissions
    },
    setLoginDomain(data: LoginDomain) {
      this.login_domain = data
      setStore({ name: 'login_domain', content: data, type: 'session' })
    },
    setSystemInfo(data: SystemInfo) {
      this.system_info = data
      if (data.icon) {
        var link = document.createElement('link')
        link.type = 'image/x-icon'
        link.rel = 'shortcut icon'
        link.href = data.icon
        document.getElementsByTagName('head')[0].appendChild(link)
      }
      document.title = data.systemName
      setStore({ name: 'system_info', content: data, type: 'session' })
    },
    setAccessToken(token) {
      setStore({ name: 'access_token', content: token, type: 'session' })
    },
    /**
     * 退出登录：清除所有登录态
     */
    LogOut() {
      return new Promise((resolve, reject) => {
        try {
          let data = {
            access_token: '',
            expires_in: '',
            refresh_token: '',
            userInfo: {},
            permissions: [],
            roles: [],
          }
          this.batchSetStore(data)
          this.setTenantId('')
          removeItemAll(['lib', 'allType', 'iconList', 'isMobile'])
          resolve()
        } catch (error) {
          reject(error)
        }
      })
    },
    setTenantId(id) {
      this.tenantId = id
      setStore({ name: 'tenantId', content: id, type: 'session' })
      setStore({ name: 'tenantId', content: id, type: '' })
    },
    /**
     * 批量设置存储（token/用户信息等）
     */
    batchSetStore(
      data,
      key = ['access_token', 'expires_in', 'refresh_token', 'userInfo', 'roles', 'permissions'],
      name?,
    ) {
      this.access_token = data.access_token
      this.refresh_token = data.refresh_token
      this.expires_in = data.expires_in
      this.roles = data.roles || []
      this.permissions = data.permissions || []
      key.forEach((item) => {
        let prop = item
        if (item == 'userInfo') {
          prop = 'userDto'
          data.userDto && this.setUserInfo(data.userDto)
        } else {
          setStore({ name: item, content: data[prop], type: 'session' })
          setStore({ name: item, content: data[prop], type: '' })
        }
      })
    },
    setUserInfo(data) {
      this.userInfo = data
      setStore({ name: 'userInfo', content: data, type: 'session' })
      setStore({ name: 'userInfo', content: data, type: '' })
    },
    setTenantInfo(info) {
      this.tenantInfo = info
      setStore({ name: 'tenantInfo', content: this.tenantInfo, type: 'session' })
    },
  },
})
