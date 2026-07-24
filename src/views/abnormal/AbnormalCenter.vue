<template>
  <div class="abnormal-layout">
    <!-- 左侧二级子菜单导航 -->
    <div class="sidebar">
      <div class="sidebar-header">
        <div class="sidebar-title">处理中心</div>
      </div>
      <div class="page-menu-box">
        <el-scrollbar>
          <div
            v-for="item in menuList"
            :key="item.tag"
            class="custom-menu-item"
            :class="{ 'custom-menu-item-active': activeMenu === item.tag }"
            @click="switchMenu(item.tag)"
          >
            <el-icon class="menu-icon"><component :is="item.icon" /></el-icon>
            <div class="item-name" :title="item.label">{{ item.label }}</div>
          </div>
        </el-scrollbar>
      </div>
    </div>

    <!-- 右侧主要内容区域 -->
    <div class="content-area" :class="{ 'is-board-mode': activeMenu === 'board' }">
      <!-- 1. 处理看板模式 -->
      <AbnormalBoard
        v-if="activeMenu === 'board'"
        :dashboardStats="dashboardStats"
        :todayNewCount="todayNewCount"
        :todayClosedCount="todayClosedCount"
        :avgDuration="avgDuration"
        :closeRate="closeRate"
        :pendingTableData="pendingTableData"
        :dashboardRawData="dashboardRawData"
        @open-drawer="onOpenDrawer"
        @switch-menu="switchMenu"
      />

      <!-- 2. 异常列表/已关闭列表模式 -->
      <AbnormalList
        v-else
        ref="abnormalListRef"
        :activeMenu="activeMenu"
        :dashboardStats="dashboardStats"
        :closeRate="closeRate"
        :affectProductionCount="affectProductionCount"
        @open-drawer="onOpenDrawer"
      />
    </div>

    <!-- 3. 共享抽屉组件：详情与处置流程 -->
    <AbnormalDetailDrawer
      v-model:visible="drawerVisible"
      :recordId="curRecordId"
      @action-success="onActionSuccess"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { Warning, CircleCheck, Histogram } from '@element-plus/icons-vue'
import {
  abnormalDashboardStats,
  abnormalMyPending,
  abnormalTrend,
  abnormalLevelDistribution,
  abnormalRuleDistribution,
  abnormalPage
} from '@/api/spc'

// 引入子组件
import AbnormalBoard from './components/AbnormalBoard.vue'
import AbnormalList from './components/AbnormalList.vue'
import AbnormalDetailDrawer from './components/AbnormalDetailDrawer.vue'

// 菜单激活
const activeMenu = ref<'board' | 'list' | 'closed'>('board')


interface MenuItem {
  label: string
  path: string
  icon: string
  tag: string
}

// 左侧菜单列表
const menuList: MenuItem[] = [
  { label: '处理看板', path: '/system/component', icon: 'Grid',tag:'board' },
  { label: '异常列表', path: '/system/defaultHome', icon: 'HomeFilled',tag:'list' },
  { label: '已处理列表', path: '/system/messageTemplate', icon: 'Message',tag:'closed' },
]

// 页面实例 Ref
const abnormalListRef = ref()

// 处理看板相关数据
const dashboardRawData = ref<any>(null)
const pendingTableData = ref<any[]>([])
const todayNewCount = ref(0)
const todayClosedCount = ref(0)
const avgDuration = ref('3.8')
const affectProductionCount = ref(13)

const dashboardStats = reactive({
  total: 0,
  pending: 0,
  processing: 0,
  closed: 0,
  pendingToday: 0,
  closeRate: 0
})

// 计算关闭率
const closeRate = computed(() => {
  if (!dashboardStats.total) return '100%'
  const rate = (dashboardStats.closed / dashboardStats.total) * 100
  return rate.toFixed(0) + '%'
})

// 共享抽屉的参数
const drawerVisible = ref(false)
const curRecordId = ref('')

// 切换菜单
function switchMenu(menu: 'board' | 'list' | 'closed') {
  activeMenu.value = menu
  if (menu === 'board') {
    loadBoardData()
  } else {
    // 刷新列表数据
    abnormalListRef.value?.loadData()
  }
}

// 业务用途：并发获取并组装处理看板所使用的所有统计仪表盘数据项
async function loadDashboard() {
  try {
    const [statsRes, pendingRes, trendRes, levelRes, ruleRes] = await Promise.all([
      abnormalDashboardStats(),
      abnormalMyPending(),
      abnormalTrend(),
      abnormalLevelDistribution(),
      abnormalRuleDistribution()
    ])

    const stats = statsRes.data?.data || {}
    const myPendingList = pendingRes.data?.data || []
    const trend = trendRes.data?.data || {}
    const levelDist = levelRes.data?.data || []
    const ruleDist = ruleRes.data?.data || []

    dashboardRawData.value = { stats, myPendingList, trend, levelDistribution: levelDist, ruleDistribution: ruleDist }
    dashboardStats.total = (stats.pending || 0) + (stats.processing || 0) + (stats.closedToday || 0)
    dashboardStats.pending = stats.pending || 0
    dashboardStats.processing = stats.processing || 0
    dashboardStats.closed = stats.closedToday || 0
    dashboardStats.pendingToday = stats.pendingToday || 0
    dashboardStats.closeRate = stats.closeRate || 0
  } catch (err) {
    console.error(err)
  }
}

// 业务用途：获取看板所关联的历史总数指标和“我的待处理”列表
async function loadBoardData() {
  try {
    await loadDashboard()
    const res = await abnormalPage({ current: 1, size: 100 })
    if (res.data?.code === 0) {
      const records = res.data.data?.records || []

      // 1. 今日新增数
      const todayStr = new Date().toISOString().split('T')[0]
      todayNewCount.value = records.filter((r: any) => r.abnormalTime && r.abnormalTime.startsWith(todayStr)).length

      // 2. 今日已关闭数
      todayClosedCount.value = records.filter((r: any) => r.status === 'CLOSED' && r.updateTime && r.updateTime.startsWith(todayStr)).length

      // 3. 平均处理时长
      const closedRecords = records.filter((r: any) => r.status === 'CLOSED')
      if (closedRecords.length > 0) {
        let totalHours = 0
        let validCount = 0
        closedRecords.forEach((r: any) => {
          if (r.abnormalTime && r.updateTime) {
            const start = new Date(r.abnormalTime).getTime()
            const end = new Date(r.updateTime).getTime()
            if (end > start) {
              totalHours += (end - start) / (1000 * 3600)
              validCount++
            }
          }
        })
        avgDuration.value = validCount > 0 ? (totalHours / validCount).toFixed(1) : '3.8'
      } else {
        avgDuration.value = '3.8'
      }

      pendingTableData.value = (dashboardRawData.value?.myPendingList || []).slice(0, 7)
    }
  } catch (err) {
    console.error(err)
  }
}

function onOpenDrawer(row: any, mode: 'detail' | 'action') {
  curRecordId.value = row.id
  drawerVisible.value = true
}

function onActionSuccess() {
  drawerVisible.value = false
  // 刷新当前视图数据
  if (activeMenu.value === 'board') {
    loadBoardData()
  } else {
    abnormalListRef.value?.loadData()
  }
}

onMounted(() => {
  loadBoardData()
})
</script>

<style lang="scss" scoped>
.abnormal-layout {
  display: flex;
  height: calc(100vh - 50px);
}

/* 二级菜单侧边栏 */
.sidebar {
  width: 240px;
  min-width: 240px;
  display: flex;
  flex-direction: column;
  height: 100%;
  border-right: 1px solid var(--jvs-border-color);
  background: var(--jvs-background);

  .sidebar-header {
    padding: 12px 16px 0;
    background: linear-gradient(179deg, rgba(30, 111, 255, 0.05) 0%, rgba(30, 111, 255, 0) 100%);
    margin-bottom: 8px;
    .sidebar-title {
      font-size: 16px;
      font-weight: 700;
      color: #1d2129;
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

/* 内容区 */
.content-area {
  flex: 1;
  //padding: 16px 20px;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  height: 100%;

  /* 业务用途：看板模式下隐藏全局滚动条并调整内边距，实现一屏流铺满 */
  &.is-board-mode {
    overflow: hidden;
    padding: 16px;
  }
}
</style>
