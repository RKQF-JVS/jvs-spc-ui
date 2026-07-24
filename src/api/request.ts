import type {
  AxiosRequestConfig,
  AxiosResponse,
  AxiosError,
  AxiosInstance,
  InternalAxiosRequestConfig,
} from 'axios'
import axios from 'axios'
import { noEmptyOfObject } from '@/util/util'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css'
import { errorCode } from '@/const/errorCode'
import router from '@/router'
import { useUserInfoStore } from '@/store/userInfo'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { ElNotification } from 'element-plus'

// 响应数据结构
interface ResponseData<T = unknown> {
  code: number
  msg?: string
  data?: T
  timestamp?: string
}

// 扩展 AxiosRequestConfig 类型
interface CustomAxiosRequestConfig extends AxiosRequestConfig {
  isNotCancel?: boolean
  isReturn?: boolean
  headers?: {
    isToken?: boolean
    type?: string
    serialize?: boolean
    decode?: boolean
    [key: string]: unknown
  }
}

// 创建 axios 实例
const instance: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_BASE_URL as string,
  timeout: 600000,
})

NProgress.configure({
  showSpinner: false,
})

let currentRoutePath: string = ''
let lastUrl: string = ''

// 请求拦截器
instance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const userStore = useUserInfoStore()
    // 注入 token
    if (userStore.sessionV3) {
      config.headers['Authorization'] = 'Bearer ' + userStore.sessionV3
    }
    // 应用标识
    config.headers['jvs-spc-ua'] = encodeURI('1.0')

    if (config.params) {
      config.params = noEmptyOfObject(config.params)
    }

    // FormData（文件上传）不做空值过滤，否则文件会被破坏
    if (config.data && !(config.data instanceof FormData)) {
      config.data = noEmptyOfObject(config.data)
    }

    return config
  },
  (err: AxiosError) => {
    return Promise.reject(err)
  },
)

// 响应拦截器
instance.interceptors.response.use(
  (res: AxiosResponse<ResponseData>) => {
    const userStore = useUserInfoStore()
    NProgress.done()
    const status = res.status || 200

    const currentRoute = router.currentRoute.value as RouteLocationNormalizedLoaded
    if (currentRoute.path !== currentRoutePath) {
      currentRoutePath = currentRoute.path
      lastUrl = window.location.href
    }

    // 401 未授权：清除登录态并跳转首页
    if (status === 401) {
      userStore.LogOut().then(() => {
        sessionStorage.setItem('lastUrl', lastUrl)
        if (currentRoute && currentRoute.path !== '/') {
          router.push({ path: '/' })
        }
      })
      return Promise.reject(new Error('Unauthorized'))
    }

    // blob 文件流下载：跳过业务 code 检查，直接返回
    if (res.config.responseType === 'blob') {
      return res
    }

    // 业务错误：code 不为 0 或 HTTP 状态非 200
    if (status !== 200 || res.data.code !== 0) {
      // msg 为空时使用友好默认提示
      const message = res.data?.msg || errorCode[status] || errorCode.default
      const config = res.config as CustomAxiosRequestConfig
      if (!config.isReturn) {
        ElNotification.closeAll()
        ElNotification.error({
          title: '提示',
          message: message,
          position: 'bottom-right',
        })
      }
      if (!config.isReturn) {
        return Promise.reject(new Error(message))
      } else {
        return res
      }
    }

    return res
  },
  (err: AxiosError) => {
    NProgress.done()
    return Promise.reject(err)
  },
)

export default instance
