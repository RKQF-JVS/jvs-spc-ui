import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/dist/index.css'
import '@/styles/common.scss'
import '@/styles/theme.scss'

// 动态首页引入
import 'jvs-dynamic-portal-ui/style.css'
import VueGridLayout from 'vue-grid-layout'
import { setJvsUiConfig } from 'jvs-dynamic-portal-ui'

import App from './App.vue'
import router from './router'
import './permission.js'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

// 动态首页全局配置（reqUrl 指向 SPC 后端服务网关前缀）
setJvsUiConfig({
  headers: {},
  reqUrl: 'jvs-spc',
  manageUrl: '#/setting/component',
})

const app = createApp(App)

// 注册 Element Plus 图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.use(ElementPlus, {
  locale: zhCn,
})
app.use(createPinia())
app.use(router)
app.use(VueGridLayout)

app.mount('#app')
