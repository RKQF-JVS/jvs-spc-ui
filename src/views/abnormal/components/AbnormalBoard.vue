<template>
  <div class="board-container">
    <!-- 顶部四个指标卡片 -->
    <div class="board-stat-cards">
      <!-- 待处理异常 -->
      <div class="board-stat-card card-pending">
        <div class="card-icon-wrapper is-purple">
          <el-icon class="card-icon"><Histogram /></el-icon>
        </div>
        <div class="card-main">
          <div class="card-title">待处理异常</div>
          <div class="card-value-row">
            <span class="card-num">{{ dashboardStats.pending }}</span>
            <span class="card-sub">今日新增 <span class="sub-num">{{ todayNewCount }}</span></span>
          </div>
        </div>
      </div>
      <!-- 处理中 -->
      <div class="board-stat-card card-processing">
        <div class="card-icon-wrapper is-blue">
          <el-icon class="card-icon"><Calendar /></el-icon>
        </div>
        <div class="card-main">
          <div class="card-title">处理中</div>
          <div class="card-value-row">
            <span class="card-num">{{ dashboardStats.processing }}</span>
            <span class="card-sub">平均处理时长 <span class="sub-text">{{ avgDuration }}h</span></span>
          </div>
        </div>
      </div>
      <!-- 今日已关闭 -->
      <div class="board-stat-card card-closed">
        <div class="card-icon-wrapper is-green">
          <el-icon class="card-icon"><CircleCheck /></el-icon>
        </div>
        <div class="card-main">
          <div class="card-title">今日已关闭</div>
          <div class="card-value-row">
            <span class="card-num">{{ todayClosedCount }}</span>
            <span class="card-sub">处理率 <span class="sub-num">{{ closeRate }}</span></span>
          </div>
        </div>
      </div>
      <!-- 平均处理时长 -->
      <div class="board-stat-card card-duration">
        <div class="card-icon-wrapper is-orange">
          <el-icon class="card-icon"><Clock /></el-icon>
        </div>
        <div class="card-main">
          <div class="card-title">平均处理时长 (小时)</div>
          <div class="card-value-row">
            <span class="card-num">{{ avgDuration }}</span>
            <span class="card-sub">较上周 <span class="sub-num">↓12%</span></span>
          </div>
        </div>
      </div>
    </div>

    <!-- 下方双栏看板内容 -->
    <div class="board-grid">
      <!-- 左栏：待处理列表 + 折线趋势 -->
      <div class="board-left">
        <!-- 我的待处理表格卡片 -->
        <div class="board-panel pending-list-panel">
          <div class="panel-header">
            <div class="panel-title-left">
              <span class="title-indicator">■</span>
              <span class="panel-title-text">我的待处理</span>
            </div>
            <el-link type="primary" :underline="false" class="more-link" @click="emitSwitchMenu">查看全部</el-link>
          </div>
          <div class="panel-body">
            <el-table :data="pendingTableData" border stripe style="width: 100%" height="100%" class="board-pending-table">
              <el-table-column prop="code" label="异常编号" min-width="140" />
              <el-table-column prop="abnormalTime" label="异常时间" min-width="150" />
              <el-table-column label="产品/工序" min-width="160">
                <template #default="{ row }">
                  {{ row.productName || '-' }} / {{ row.processName || '-' }}
                </template>
              </el-table-column>
              <el-table-column prop="inspectionItemName" label="检测项目" min-width="110" />
              <el-table-column label="异常等级" min-width="90" align="center">
                <template #default="{ row }">
                  <span class="level-badge" :class="'is-' + (row.abnormalLevel || 'p1').toLowerCase()">
                    {{ row.abnormalLevel || 'P1' }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="abnormalValue" label="异常点" min-width="130">
                <template #default="{ row }">
                  <span v-if="row.abnormalValue != null">值: {{ row.abnormalValue }}</span>
                  <span v-else>-</span>
                </template>
              </el-table-column>
              <el-table-column label="规则说明" min-width="200" show-overflow-tooltip>
                <template #default="{ row }">
                  {{ formatRules(row.abnormalRules) }}
                </template>
              </el-table-column>
              <el-table-column label="操作" width="130" align="center" fixed="right">
                <template #default="{ row }">
                  <el-button link type="primary" class="op-link-btn" @click="emitOpenDrawer(row, 'detail')">详情</el-button>
                  <el-divider direction="vertical" />
                  <el-button link type="primary" class="op-link-btn" @click="emitOpenDrawer(row, 'action')">去处理</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>

        <!-- 异常趋势图 -->
        <div class="board-panel trend-panel">
          <div class="panel-header">
            <div class="panel-title-left">
              <span class="title-indicator">■</span>
              <span class="panel-title-text">异常趋势</span>
            </div>
            <div class="trend-select-box">
              <el-radio-group v-model="trendTimeRange" size="small" @change="updateTrendChart">
                <el-radio-button value="week">本周</el-radio-button>
                <el-radio-button value="month">本月</el-radio-button>
              </el-radio-group>
            </div>
          </div>
          <div class="panel-body">
            <div ref="trendChartRef" class="board-chart-container"></div>
          </div>
        </div>
      </div>

      <!-- 右侧：等级分布 + 触发规则分布 -->
      <div class="board-right">
        <!-- 等级分布饼图 -->
        <div class="board-panel level-panel">
          <div class="panel-header">
            <div class="panel-title-left">
              <span class="title-indicator">■</span>
              <span class="panel-title-text">按等级分布</span>
            </div>
          </div>
          <div class="panel-body">
            <div ref="levelChartRef" class="board-chart-container pie-chart"></div>
          </div>
        </div>

        <!-- 触发规则条形图 -->
        <div class="board-panel rule-panel">
          <div class="panel-header">
            <div class="panel-title-left">
              <span class="title-indicator">■</span>
              <span class="panel-title-text">按触发规则分布</span>
            </div>
          </div>
          <div class="panel-body">
            <div ref="ruleChartRef" class="board-chart-container bar-chart"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { Histogram, Calendar, CircleCheck, Clock } from '@element-plus/icons-vue'
import * as echarts from 'echarts'

// 定义 Props 属性
const props = defineProps<{
  dashboardStats: any
  todayNewCount: number
  todayClosedCount: number
  avgDuration: string
  closeRate: string
  pendingTableData: any[]
  dashboardRawData: any
}>()

// 定义 Emits 事件
const emit = defineEmits<{
  (e: 'open-drawer', row: any, mode: 'detail' | 'action'): void
  (e: 'switch-menu', menu: 'list'): void
}>()

const trendTimeRange = ref<'week' | 'month'>('week')

const trendChartRef = ref<HTMLElement | null>(null)
const levelChartRef = ref<HTMLElement | null>(null)
const ruleChartRef = ref<HTMLElement | null>(null)

let trendChartInstance: echarts.ECharts | null = null
let levelChartInstance: echarts.ECharts | null = null
let ruleChartInstance: echarts.ECharts | null = null

// 监听数据改变触发图表更新
watch(() => props.dashboardRawData, (newVal) => {
  if (newVal) {
    nextTick(() => {
      initBoardCharts()
    })
  }
}, { deep: true })

// 业务用途：初始化三个看板统计图表的容器实例
function initBoardCharts() {
  if (trendChartRef.value && !trendChartInstance) {
    trendChartInstance = echarts.init(trendChartRef.value)
  }
  if (levelChartRef.value && !levelChartInstance) {
    levelChartInstance = echarts.init(levelChartRef.value)
  }
  if (ruleChartRef.value && !ruleChartInstance) {
    ruleChartInstance = echarts.init(ruleChartRef.value)
  }
  updateBoardCharts()
}

// 业务用途：全量更新看板中的折线图、饼图和柱状图数据显示
function updateBoardCharts() {
  updateTrendChart()
  updateLevelChart()
  updateRuleChart()
}

// 业务用途：更新折线趋势图
function updateTrendChart() {
  if (!trendChartInstance) return

  const trendData = props.dashboardRawData?.trend || {}
  const dates: string[] = trendData.dates || []
  const newCounts: number[] = trendData.newCount || []
  const closedCounts: number[] = trendData.closedCount || []

  const hasRealTrend = newCounts.some(c => c > 0) || closedCounts.some(c => c > 0)

  const option: echarts.EChartsOption = {
    title: hasRealTrend ? undefined : {
      text: '暂无实际数据',
      left: 'center',
      top: 'center',
      textStyle: { color: '#86909c', fontSize: 14, fontWeight: 'normal' }
    },
    tooltip: hasRealTrend ? { trigger: 'axis' } : { show: false },
    legend: {
      show: hasRealTrend,
      right: '5%',
      icon: 'circle',
      textStyle: { color: '#86909c' }
    },
    grid: { left: '5%', right: '5%', top: '15%', bottom: '10%', containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates,
      axisLine: { lineStyle: { color: '#e5e6eb' } },
      axisLabel: { color: '#86909c' }
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      splitLine: { lineStyle: { color: '#f2f3f5' } },
      axisLabel: { color: '#86909c' }
    },
    series: hasRealTrend ? [
      {
        name: '新增',
        type: 'line',
        smooth: true,
        showSymbol: false,
        data: newCounts,
        lineStyle: { color: '#1e6fff', width: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(30, 111, 255, 0.15)' },
            { offset: 1, color: 'rgba(30, 111, 255, 0.01)' }
          ])
        },
        itemStyle: { color: '#1e6fff' }
      },
      {
        name: '关闭',
        type: 'line',
        smooth: true,
        showSymbol: false,
        data: closedCounts,
        lineStyle: { color: '#40b568', width: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(64, 181, 104, 0.15)' },
            { offset: 1, color: 'rgba(64, 181, 104, 0.01)' }
          ])
        },
        itemStyle: { color: '#40b568' }
      }
    ] : []
  }
  trendChartInstance.setOption(option, true)
}

// 业务用途：更新饼图分布比例
function updateLevelChart() {
  if (!levelChartInstance) return

  const colorMap: Record<string, string> = {
    p1: '#b81d18', P1: '#b81d18',
    p2: '#e62645', P2: '#e62645',
    p3: '#f59a00', P3: '#f59a00',
    p4: '#40b568', P4: '#40b568',
    p5: '#825ad6', P5: '#825ad6'
  }

  const levelDistRaw = props.dashboardRawData?.levelDistribution || []
  const levelData = levelDistRaw.map((d: any) => ({
    name: String(d.level || d.name || '').toUpperCase(),
    value: d.count || d.value || 0,
    itemStyle: { color: colorMap[d.level || d.name] || '#999' }
  }))

  const hasRealData = levelData.some(d => d.value > 0)

  const option: echarts.EChartsOption = {
    title: hasRealData ? undefined : {
      text: '暂无实际数据',
      left: 'center',
      top: 'center',
      textStyle: { color: '#86909c', fontSize: 14, fontWeight: 'normal' }
    },
    tooltip: hasRealData ? {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)'
    } : { show: false },
    legend: {
      show: hasRealData,
      bottom: '5%',
      left: 'center',
      icon: 'rect',
      itemWidth: 10,
      itemHeight: 10,
      textStyle: { color: '#4e5969' }
    },
    series: [
      {
        name: '等级分布',
        type: 'pie',
        radius: ['50%', '70%'],
        avoidLabelOverlap: true,
        label: {
          show: hasRealData,
          position: 'outside',
          formatter: '{d}%',
          color: '#86909c'
        },
        labelLine: {
          show: hasRealData,
          length: 8,
          length2: 10,
          lineStyle: { color: '#e5e6eb' }
        },
        data: hasRealData ? levelData : []
      }
    ]
  }
  levelChartInstance.setOption(option, true)
}

// 业务用途：更新柱状分布比例
function updateRuleChart() {
  if (!ruleChartInstance) return

  const ruleDist = props.dashboardRawData?.ruleDistribution || []
  const hasRealRuleData = ruleDist.some((d: any) => d.value > 0)
  const displayRules = ruleDist.map((d: any) => String(d.name || ''))
  const ruleCounts = ruleDist.map((d: any) => d.value)

  const option: echarts.EChartsOption = {
    title: hasRealRuleData ? undefined : {
      text: '暂无实际数据',
      left: 'center',
      top: 'center',
      textStyle: { color: '#86909c', fontSize: 14, fontWeight: 'normal' }
    },
    /* 业务用途：控制图表在窄屏容器下的外边距并包含轴标签，防止长文字规则名称被截断 */
    grid: { left: '5%', right: '12%', top: '5%', bottom: '15%', containLabel: true },
    tooltip: hasRealRuleData ? { trigger: 'axis', axisPointer: { type: 'shadow' } } : { show: false },
    xAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#f2f3f5', type: 'dashed' } },
      axisLabel: { color: '#86909c' }
    },
    yAxis: {
      type: 'category',
      data: displayRules.reverse(),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#4e5969' }
    },
    series: [
      {
        name: '异常数',
        type: 'bar',
        data: hasRealRuleData ? [...ruleCounts].reverse() : [],
        barWidth: 10,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#e8f3ff' },
            { offset: 1, color: '#1e6fff' }
          ]),
          borderRadius: [0, 5, 5, 0]
        },
        label: {
          show: hasRealRuleData,
          position: 'right',
          color: '#86909c',
          fontSize: 11
        }
      }
    ]
  }
  ruleChartInstance.setOption(option, true)
}

function handleResize() {
  trendChartInstance?.resize()
  levelChartInstance?.resize()
  ruleChartInstance?.resize()
}

// 格式化判异规则文本
function formatRules(rules: any): string {
  if (!rules) return '-'
  if (Array.isArray(rules)) {
    if (rules.length === 0) return '-'
    return rules.map((r: any) => {
      if (typeof r === 'object' && r !== null) {
        return r.ruleDescription || r.ruleCode || JSON.stringify(r)
      }
      return String(r)
    }).join('; ')
  }
  if (typeof rules === 'string') {
    try {
      const parsed = JSON.parse(rules)
      if (Array.isArray(parsed)) {
        return formatRules(parsed)
      }
    } catch {
      //
    }
    return rules.trim() || '-'
  }
  return String(rules)
}

function emitOpenDrawer(row: any, mode: 'detail' | 'action') {
  emit('open-drawer', row, mode)
}

function emitSwitchMenu() {
  emit('switch-menu', 'list')
}

onMounted(() => {
  window.addEventListener('resize', handleResize)
  if (props.dashboardRawData) {
    nextTick(() => {
      initBoardCharts()
    })
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  trendChartInstance?.dispose()
  levelChartInstance?.dispose()
  ruleChartInstance?.dispose()
})
</script>

<style lang="scss" scoped>
.board-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  height: 100%;
  overflow: hidden; /* 业务用途：限制超出边界，防止主页面出现全局纵向双滚动条 */
}

.board-stat-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  width: 100%;
  flex-shrink: 0; /* 业务用途：统计卡片高度固定不缩放 */
}

.board-stat-card {
  background: #fff;
  border: 1px solid var(--jvs-border-color);
  border-radius: 8px;
  padding: 16px 24px;
  display: flex;
  align-items: center;
  gap: 16px;

  .card-icon-wrapper {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    .card-icon {
      font-size: 22px;
    }

    &.is-purple {
      background-color: rgba(108, 93, 211, 0.1);
      color: #6c5dd3;
    }
    &.is-blue {
      background-color: rgba(30, 111, 255, 0.1);
      color: var(--jvs-primary-color);
    }
    &.is-green {
      background-color: rgba(54, 180, 82, 0.1);
      color: var(--jvs-success-color);
    }
    &.is-orange {
      background-color: rgba(255, 178, 0, 0.1);
      color: #fa8c16;
    }
  }

  .card-main {
    display: flex;
    flex-direction: column;
    gap: 2px;

    .card-title {
      font-size: 13px;
      color: #86909c;
    }
    .card-value-row {
      display: flex;
      align-items: baseline;
      gap: 10px;
      
      .card-num {
        font-size: 28px;
        font-weight: 700;
        color: #1d2129;
        font-family: SourceHanSansCN-Bold, "Helvetica Neue", Arial, sans-serif !important;
      }
      .card-sub {
        font-size: 12px;
        color: #86909c;
        
        .sub-num, .sub-text {
          color: var(--jvs-primary-color);
          font-weight: 600;
        }
      }
    }
  }
}

.board-grid {
  display: flex;
  gap: 16px;
  width: 100%;
  flex: 1;
  min-height: 0; /* 业务用途：确保子组件在弹性计算下可以缩小的关键属性 */
}

.board-left {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;

  /* 业务用途：定义左侧表格与趋势图的占比，多分配高度给表格展示数据 */
  .pending-list-panel {
    flex: 1.2;
    min-height: 0;
  }
  .trend-panel {
    flex: 1;
    min-height: 0;
  }
}

.board-right {
  width: 560px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;

  /* 业务用途：定义右侧两个统计饼图与柱状图等高分摊 */
  .level-panel,
  .rule-panel {
    flex: 1;
    min-height: 0;
  }
}

.board-panel {
  background: #fff;
  border: 1px solid var(--jvs-border-color);
  border-radius: 6px;
  padding: 16px;
  display: flex;
  flex-direction: column;

  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
    flex-shrink: 0; /* 业务用途：控制面板头部高度固定 */

    .panel-title-left {
      display: flex;
      align-items: center;
      gap: 8px;
      .title-indicator { color: var(--jvs-primary-color); }
      .panel-title-text { font-size: 14px; font-family: SourceHanSansCN-Bold !important; color: var(--jvs-text-color); }
    }
  }

  .panel-body {
    width: 100%;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
}

.board-chart-container {
  width: 100%;
  height: 100%;
  flex: 1;
  min-height: 0;
  &.pie-chart { height: 100%; }
  &.bar-chart { height: 100%; }
}

.level-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  text-align: center;
  color: #fff;

  &.is-p1 { background-color: #ff194c; }
  &.is-p2 { background-color: #fa8c16; }
  &.is-p3 { background-color: #fadb14; color: var(--jvs-text-color); }
  &.is-p4 { background-color: #52c41a; }
  &.is-p5 { background-color: #1890ff; }
}
</style>
