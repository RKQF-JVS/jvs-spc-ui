import pcLayout from '@/views/layoutPage/LayoutPage.vue'
import systemLayout from '@/views/system/SystemPage.vue'

export default [
  {
    path: '/404',
    component: () => import('@/components/error-page/404.vue'),
    name: '404',
    meta: { keepAlive: true, isTab: false, isAuth: false },
  },
  {
    path: '/',
    name: '默认页',
    redirect: '/home',
  },
  {
    path: '/home',
    name: '主体布局',
    component: pcLayout,
    redirect: '/home/index',
    children: [
      {
        path: '/home/index',
        component: () => import('@/views/dynamic/page/ViewPage.vue'),
        name: '首页',
        meta: { keepAlive: false, isTab: false, isAuth: true },
      },
      {
        path: '/dashboard',
        component: () => import('@/views/dashboard/DashboardPage.vue'),
        name: '总览看板',
        meta: { keepAlive: false, isTab: false, isAuth: false },
      },
      {
        path: '/workbench',
        component: () => import('@/views/workbench/SpcWorkbench.vue'),
        name: 'SPC管理',
        meta: { keepAlive: false, isAuth: false },
      },
      {
        path: '/abnormal',
        component: () => import('@/views/abnormal/AbnormalCenter.vue'),
        name: '异常处理中心',
        meta: { keepAlive: false, isAuth: false },
      },
      // 系统管理（左侧菜单+右侧内容双栏布局）
      {
        path: '/system',
        component: systemLayout,
        redirect: '/system/component',
        name: '系统管理',
        children: [
          {
            path: '/system/component',
            component: () => import('@/views/dynamic/page/ComponentSet.vue'),
            name: '组件管理',
            meta: { keepAlive: true, isTab: false, isAuth: false },
          },
          {
            path: '/system/defaultHome',
            component: () => import('@/views/dynamic/page/DefaultHome.vue'),
            name: '默认首页',
            meta: { keepAlive: true, isTab: false, isAuth: false },
          },
          {
            path: '/system/messageTemplate',
            component: () => import('@/views/system/MessageTemplatePage.vue'),
            name: '消息模板',
            meta: { keepAlive: true, isTab: false, isAuth: false },
          },
        ],
      },
      // 动态首页 manageUrl 闭环：短路径重定向到系统管理下的组件管理
      {
        path: '/setting/component',
        redirect: '/system/component',
      },
    ],
  },
  {
    path: '/setting/component/design',
    name: '组件设计',
    component: () => import('@/views/dynamic/page/ComponentDesign.vue'),
    meta: { keepAlive: true, isTab: false, isAuth: true },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/404',
  },
]
